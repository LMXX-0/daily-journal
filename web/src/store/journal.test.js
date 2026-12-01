import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTrash,
  exportJson,
  getRecord,
  getRecordByDate,
  importJson,
  listRecords,
  listTrash,
  purgeRecord,
  removeRecord,
  restoreLocal,
  softDeleteLocal,
  sortRecords,
  upsertRecord,
} from './journal'

const KEY = 'daily-journal:records'

function seed(raw) {
  localStorage.setItem(KEY, raw)
}

describe('journal store: 本地读写', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('空数据返回空数组', () => {
    expect(listRecords()).toEqual([])
  })

  it('数据损坏时回退为空数组而不是抛错', () => {
    seed('not-json{{{')
    expect(listRecords()).toEqual([])
  })

  it('缺少 date 的脏记录会被过滤', () => {
    seed(
      JSON.stringify([
        { id: 'x', title: 'no date' },
        { id: 'y', date: '2026-12-01' },
      ])
    )
    expect(listRecords()).toHaveLength(1)
    expect(listRecords()[0].id).toBe('y')
  })

  it('upsertRecord 新建记录并生成 id/时间戳', () => {
    const rec = upsertRecord({ date: '2026-12-01', title: '第一天', content: '正文' })
    expect(rec.id).toBeTruthy()
    expect(rec.createdAt).toBeGreaterThan(0)
    expect(rec.updatedAt).toBe(rec.createdAt)
    expect(listRecords()).toHaveLength(1)
    expect(listRecords()[0].title).toBe('第一天')
  })

  it('upsertRecord 按 id 更新且保留 createdAt', () => {
    const first = upsertRecord({ date: '2026-12-01', title: 'A' })
    const second = upsertRecord({ ...first, title: 'B' })
    expect(listRecords()).toHaveLength(1)
    expect(second.title).toBe('B')
    expect(second.createdAt).toBe(first.createdAt)
    expect(second.updatedAt).toBeGreaterThanOrEqual(first.updatedAt)
  })

  it('getRecord / removeRecord 正常', () => {
    const rec = upsertRecord({ date: '2026-12-01', title: 'A' })
    expect(getRecord(rec.id).title).toBe('A')
    removeRecord(rec.id)
    expect(getRecord(rec.id)).toBeNull()
    expect(listRecords()).toHaveLength(0)
  })

  it('sortRecords 按日期倒序，同日按更新时间倒序', () => {
    const sorted = sortRecords([
      { id: '1', date: '2026-11-01', updatedAt: 1 },
      { id: '2', date: '2026-12-01', updatedAt: 1 },
      { id: '3', date: '2026-12-01', updatedAt: 2 },
    ])
    expect(sorted.map((r) => r.id)).toEqual(['3', '2', '1'])
  })
})

describe('journal store: 导入导出', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('exportJson 与 importJson 往返一致', () => {
    upsertRecord({ date: '2026-12-01', title: 'A', content: 'c', tags: ['t'] })
    const json = exportJson()
    localStorage.clear()
    const result = importJson(json)
    expect(result.total).toBe(1)
    expect(listRecords()[0].title).toBe('A')
    expect(listRecords()[0].tags).toEqual(['t'])
  })

  it('importJson 合并模式：同 id 保留较新版本', () => {
    const base = upsertRecord({ date: '2026-12-01', title: 'local' })
    const older = { ...base, title: 'older', updatedAt: base.updatedAt - 1000 }
    importJson(JSON.stringify({ records: [older] }))
    expect(listRecords()[0].title).toBe('local')

    const newer = { ...base, title: 'newer', updatedAt: base.updatedAt + 1000 }
    importJson(JSON.stringify({ records: [newer] }))
    expect(listRecords()[0].title).toBe('newer')
  })

  it('importJson 覆盖模式：清空已有数据', () => {
    upsertRecord({ date: '2026-11-01', title: 'old' })
    importJson(JSON.stringify([{ date: '2026-12-01', title: 'new' }]), { mode: 'replace' })
    expect(listRecords().map((r) => r.title)).toEqual(['new'])
  })

  it('importJson 拒绝非法输入', () => {
    expect(() => importJson('not json')).toThrow()
    expect(() => importJson(JSON.stringify({}))).toThrow()
    expect(() => importJson(JSON.stringify({ records: [{ title: '无日期' }] }))).toThrow()
  })
})

describe('journal store: 一天一篇', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('同日期无 id 新建时更新已有记录，不产生重复', () => {
    const first = upsertRecord({ date: '2026-12-01', title: 'A' })
    const second = upsertRecord({ date: '2026-12-01', title: 'B' })
    const list = listRecords()
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe(first.id)
    expect(list[0].title).toBe('B')
    expect(second.id).toBe(first.id)
  })

  it('getRecordByDate 按日期取记录', () => {
    upsertRecord({ date: '2026-12-01', title: 'A' })
    expect(getRecordByDate('2026-12-01').title).toBe('A')
    expect(getRecordByDate('2026-12-02')).toBeNull()
  })

  it('编辑时改到已被占用的日期会报冲突', () => {
    const a = upsertRecord({ date: '2026-12-01', title: 'A' })
    upsertRecord({ date: '2026-12-02', title: 'B' })
    expect(() => upsertRecord({ ...a, date: '2026-12-02' })).toThrow('该日期已有记录')
  })
})

describe('journal store: 最近删除', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('删除移入回收站，可恢复', () => {
    const record = upsertRecord({ date: '2026-12-01', title: 'A', content: 'c' })
    softDeleteLocal(record.id)
    expect(listRecords()).toHaveLength(0)
    expect(listTrash()).toHaveLength(1)
    expect(listTrash()[0].title).toBe('A')

    restoreLocal(record.id)
    expect(listRecords()).toHaveLength(1)
    expect(listRecords()[0].title).toBe('A')
    expect(listTrash()).toHaveLength(0)
  })

  it('同日期已有记录时拒绝恢复', () => {
    const record = upsertRecord({ date: '2026-12-01', title: 'A' })
    softDeleteLocal(record.id)
    upsertRecord({ date: '2026-12-01', title: 'B' })
    expect(() => restoreLocal(record.id)).toThrow('该日期已有记录')
  })

  it('purgeRecord / clearTrash 清空回收站', () => {
    const a = upsertRecord({ date: '2026-12-01', title: 'A' })
    const b = upsertRecord({ date: '2026-12-02', title: 'B' })
    softDeleteLocal(a.id)
    softDeleteLocal(b.id)
    expect(listTrash()).toHaveLength(2)
    purgeRecord(a.id)
    expect(listTrash()).toHaveLength(1)
    clearTrash()
    expect(listTrash()).toHaveLength(0)
  })
})
