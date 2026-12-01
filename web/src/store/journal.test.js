import { beforeEach, describe, expect, it } from 'vitest'
import {
  exportJson,
  getRecord,
  importJson,
  listRecords,
  removeRecord,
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
