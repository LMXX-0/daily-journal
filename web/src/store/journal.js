/**
 * 每日记录的数据层。
 * - localStorage 是本地缓存（离线可用、秒开）；
 * - 服务端文件（server/data/journal.json）是权威存储，防止清缓存丢数据。
 * 组件不要直接读写 localStorage，一律通过这里的方法。
 */
import * as serverApi from './server'

const RECORDS_KEY = 'daily-journal:records'
const SETTINGS_KEY = 'daily-journal:settings'
const TOMBSTONES_KEY = 'daily-journal:tombstones'
const TRASH_KEY = 'daily-journal:trash'

function uuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch (err) {
    console.warn(`[journal] 读取 ${key} 失败，使用默认值`, err)
    return fallback
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
      const quotaError = new Error(
        '本地存储空间不足，保存失败。请先「导出 JSON」备份后清理浏览器数据。'
      )
      quotaError.name = 'QuotaExceededError'
      throw quotaError
    }
    throw err
  }
}

function isRecordLike(record) {
  return (
    record &&
    typeof record === 'object' &&
    typeof record.date === 'string' &&
    record.date.trim() !== ''
  )
}

function normalizeRecord(input, now) {
  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : uuid(),
    date: String(input.date).slice(0, 10),
    title: String(input.title ?? '').trim(),
    content: String(input.content ?? ''),
    comment: String(input.comment ?? ''),
    tags: Array.isArray(input.tags)
      ? input.tags
          .map((tag) => String(tag).trim())
          .filter(Boolean)
          .slice(0, 20)
      : [],
    createdAt: Number(input.createdAt) || now,
    updatedAt: Number(input.updatedAt) || now,
  }
}

/** 按日期倒序（同日再按更新时间倒序）排序 */
export function sortRecords(records) {
  return [...records].sort((a, b) => {
    const byDate = String(b.date).localeCompare(String(a.date))
    if (byDate !== 0) return byDate
    return (b.updatedAt || 0) - (a.updatedAt || 0)
  })
}

// ---- 本地读写 ----

export function listRecords() {
  const list = readJson(RECORDS_KEY, [])
  return Array.isArray(list) ? sortRecords(list.filter(isRecordLike)) : []
}

export function getRecord(id) {
  const record = listRecords().find((item) => item.id === id)
  return record ?? null
}

export function getRecordByDate(date) {
  return listRecords().find((item) => item.date === date) ?? null
}

/**
 * 新建或更新一条记录（仅本地缓存）；要同步到服务端请用 upsertAndSync。
 * 一天一篇：同日期只保留一篇——新建时若该日期已有记录则更新它，
 * 同日期的其它记录会被移入「最近删除」。
 */
export function upsertRecord(input) {
  const now = Date.now()
  const records = readJson(RECORDS_KEY, [])
  const normalized = normalizeRecord(input, now)

  // 有 id 按 id 定位；否则按同日期定位（一天一篇）
  let target = input.id ? records.find((item) => item && item.id === normalized.id) : null
  if (!target) target = records.find((item) => item && item.date === normalized.date) || null

  if (target) {
    normalized.id = target.id
    // 编辑已有记录且改到另一天：目标日期已被占用则报冲突
    if (target.date !== normalized.date) {
      const conflict = records.some(
        (item) => item && item.id !== target.id && item.date === normalized.date
      )
      if (conflict) throw new Error('该日期已有记录，请选择其他日期')
    }
  }

  // 一天一篇：同日期其它记录移入回收站
  const duplicates = records.filter(
    (item) => item && item.date === normalized.date && item.id !== normalized.id
  )
  if (duplicates.length) {
    const trash = readJson(TRASH_KEY, [])
    for (const duplicate of duplicates) trash.push({ ...duplicate, deletedAt: now })
    writeJson(TRASH_KEY, trash)
  }

  const existing = records.find((item) => item && item.id === normalized.id)
  const record = {
    ...(existing || {}),
    ...normalized,
    createdAt: (existing && existing.createdAt) || now,
    updatedAt: now,
  }

  const next = records.filter((item) => item && item.id !== record.id && item.date !== record.date)
  next.push(record)
  writeJson(RECORDS_KEY, sortRecords(next))
  return record
}

/** 删除一条记录（仅本地缓存）；要同步到服务端请用 removeAndSync。 */
export function removeRecord(id) {
  const records = readJson(RECORDS_KEY, []).filter((item) => item && item.id !== id)
  writeJson(RECORDS_KEY, records)
  return records
}

// ---- 最近删除（回收站，仅本地缓存） ----

export function listTrash() {
  const list = readJson(TRASH_KEY, [])
  return Array.isArray(list)
    ? [...list].sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0))
    : []
}

/** 把某条记录移入回收站（仅本地）。 */
export function softDeleteLocal(id) {
  const record = getRecord(id)
  if (!record) throw new Error('记录不存在')
  writeJson(
    RECORDS_KEY,
    readJson(RECORDS_KEY, []).filter((item) => item && item.id !== id)
  )
  const trash = readJson(TRASH_KEY, [])
  trash.push({ ...record, deletedAt: Date.now() })
  writeJson(TRASH_KEY, trash)
  return record
}

/** 从回收站恢复（仅本地）；同日期已有记录时拒绝恢复。 */
export function restoreLocal(id) {
  const trash = readJson(TRASH_KEY, [])
  const entry = trash.find((item) => item && item.id === id)
  if (!entry) throw new Error('回收站中找不到该记录')
  if (getRecordByDate(entry.date)) throw new Error('该日期已有记录，无法恢复')

  const record = { ...entry }
  delete record.deletedAt
  const restored = { ...record, updatedAt: Date.now() }
  writeJson(
    TRASH_KEY,
    trash.filter((item) => item && item.id !== id)
  )
  const records = readJson(RECORDS_KEY, [])
  records.push(restored)
  writeJson(RECORDS_KEY, sortRecords(records))
  return restored
}

/** 从回收站彻底删除一条。 */
export function purgeRecord(id) {
  writeJson(
    TRASH_KEY,
    readJson(TRASH_KEY, []).filter((item) => item && item.id !== id)
  )
}

/** 清空回收站。 */
export function clearTrash() {
  writeJson(TRASH_KEY, [])
}

export function exportJson() {
  return JSON.stringify(
    {
      app: 'daily-journal',
      version: 1,
      exportedAt: new Date().toISOString(),
      records: listRecords(),
    },
    null,
    2
  )
}

/** 解析导入文本并校验，返回 { count, invalid }，不做写入。 */
export function previewImport(text) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (err) {
    throw new Error('文件不是合法的 JSON')
  }

  const raw = Array.isArray(parsed) ? parsed : parsed && parsed.records
  if (!Array.isArray(raw)) {
    throw new Error('JSON 格式不正确：缺少 records 数组')
  }

  const valid = raw.filter(isRecordLike)
  if (valid.length === 0) {
    throw new Error('没有可导入的有效记录（每条记录需包含 date 字段）')
  }
  return { count: valid.length, invalid: raw.length - valid.length }
}

/**
 * 从 JSON 文本导入记录（仅本地缓存）。
 * mode = 'merge'（默认）合并，同 id 保留较新；mode = 'replace' 覆盖全部。
 */
export function importJson(text, { mode = 'merge' } = {}) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (err) {
    throw new Error('文件不是合法的 JSON')
  }

  const raw = Array.isArray(parsed) ? parsed : parsed && parsed.records
  if (!Array.isArray(raw)) {
    throw new Error('JSON 格式不正确：缺少 records 数组')
  }

  const now = Date.now()
  const incoming = raw.filter(isRecordLike).map((record) => normalizeRecord(record, now))
  if (incoming.length === 0) {
    throw new Error('没有可导入的有效记录（每条记录需包含 date 字段）')
  }

  const base = mode === 'replace' ? [] : listRecords()
  const byId = new Map(base.map((record) => [record.id, record]))

  for (const record of incoming) {
    const existing = byId.get(record.id)
    if (!existing || record.updatedAt >= existing.updatedAt) {
      byId.set(record.id, record)
    }
  }

  const merged = sortRecords([...byId.values()])
  writeJson(RECORDS_KEY, merged)
  return { imported: incoming.length, total: merged.length }
}

export function getSettings() {
  return readJson(SETTINGS_KEY, {})
}

export function saveSettings(patch) {
  const next = { ...getSettings(), ...patch }
  writeJson(SETTINGS_KEY, next)
  return next
}

// ---- 服务端同步 ----

function listTombstones() {
  const list = readJson(TOMBSTONES_KEY, [])
  return Array.isArray(list) ? list : []
}

function writeTombstones(list) {
  writeJson(TOMBSTONES_KEY, list)
}

function addTombstone(id) {
  const list = listTombstones().filter((item) => item && item.id !== id)
  list.push({ id, deletedAt: Date.now() })
  writeTombstones(list)
}

function clearTombstone(id) {
  writeTombstones(listTombstones().filter((item) => item && item.id !== id))
}

/** 新建/编辑并同步到服务端；本地写入失败时返回 saved=false。 */
export async function upsertAndSync(input) {
  let record
  try {
    record = upsertRecord(input)
  } catch (err) {
    return { record: null, saved: false, synced: false, error: err }
  }

  try {
    await serverApi.putRecords([record])
    return { record, saved: true, synced: true }
  } catch (err) {
    return { record, saved: true, synced: false }
  }
}

/** 删除并同步到服务端（移入「最近删除」）；离线时保留墓碑。 */
export async function removeAndSync(id) {
  try {
    softDeleteLocal(id)
  } catch (err) {
    return { saved: false, synced: false, error: err }
  }

  try {
    addTombstone(id)
  } catch (err) {
    // 墓碑写失败不影响删除本身
  }

  try {
    await serverApi.deleteRecord(id)
    try {
      clearTombstone(id)
    } catch (err) {
      // 清理墓碑失败无碍，下次同步会再次应用删除
    }
    return { saved: true, synced: true }
  } catch (err) {
    return { saved: true, synced: false }
  }
}

/** 批量删除并同步（逐条移入最近删除并删除服务端）。 */
export async function removeManyAndSync(ids) {
  let removed = 0
  let synced = 0
  for (const id of ids) {
    const result = await removeAndSync(id)
    if (result.saved) removed += 1
    if (result.synced) synced += 1
  }
  return { removed, synced, total: ids.length }
}

/** 从「最近删除」恢复并同步。 */
export async function restoreAndSync(id) {
  let record
  try {
    record = restoreLocal(id)
  } catch (err) {
    return { saved: false, synced: false, error: err }
  }

  try {
    clearTombstone(id)
  } catch (err) {
    // 忽略
  }

  try {
    await serverApi.putRecords([record])
    return { saved: true, synced: true }
  } catch (err) {
    return { saved: true, synced: false }
  }
}

/**
 * 启动/手动同步：拉取服务端记录，与本地缓存按「updatedAt 较新者胜」合并，
 * 应用离线删除墓碑，然后把权威集合回写服务端与本地。
 * 服务端不可用时抛出 Error（调用方降级为离线）。
 */
export async function syncWithServer() {
  const { records: serverRecords } = await serverApi.fetchRecords()
  const localRecords = listRecords()
  const tombstones = listTombstones()

  const byId = new Map()
  for (const record of serverRecords) byId.set(record.id, record)
  for (const record of localRecords) {
    const existing = byId.get(record.id)
    if (!existing || (record.updatedAt || 0) >= (existing.updatedAt || 0)) {
      byId.set(record.id, record)
    }
  }
  for (const tomb of tombstones) {
    const record = byId.get(tomb.id)
    if (record && (record.updatedAt || 0) <= (tomb.deletedAt || 0)) {
      byId.delete(tomb.id)
    }
  }

  const merged = sortRecords([...byId.values()])
  await serverApi.replaceRecords(merged)
  writeJson(RECORDS_KEY, merged)
  writeTombstones([])
  return { total: merged.length }
}
