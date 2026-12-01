/**
 * 每日记录的数据层：localStorage 是唯一的数据源。
 * 组件不要直接读写 localStorage，一律通过这里的方法。
 */

const RECORDS_KEY = 'daily-journal:records'
const SETTINGS_KEY = 'daily-journal:settings'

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
  localStorage.setItem(key, JSON.stringify(value))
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
    mood: String(input.mood ?? ''),
    tags: Array.isArray(input.tags)
      ? input.tags
          .map((tag) => String(tag).trim())
          .filter(Boolean)
          .slice(0, 20)
      : [],
    createdAt: Number(input.createdAt) || now,
    updatedAt: Number(input.updatedAt) || now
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

export function listRecords() {
  const list = readJson(RECORDS_KEY, [])
  return Array.isArray(list) ? sortRecords(list.filter(isRecordLike)) : []
}

export function getRecord(id) {
  const record = listRecords().find((item) => item.id === id)
  return record ?? null
}

/** 新建或更新一条记录；有 id 走更新，否则新建。 */
export function upsertRecord(input) {
  const now = Date.now()
  const records = readJson(RECORDS_KEY, [])
  const normalized = normalizeRecord(input, now)
  const index = records.findIndex((item) => item && item.id === normalized.id)

  if (index >= 0) {
    const existing = records[index]
    records[index] = {
      ...existing,
      ...normalized,
      createdAt: existing.createdAt || now,
      updatedAt: now
    }
  } else {
    records.push(normalized)
  }

  writeJson(RECORDS_KEY, sortRecords(records))
  return normalized
}

export function removeRecord(id) {
  const records = readJson(RECORDS_KEY, []).filter((item) => item && item.id !== id)
  writeJson(RECORDS_KEY, records)
  return records
}

/** 导出为带元信息的 JSON 文本 */
export function exportJson() {
  return JSON.stringify(
    {
      app: 'daily-journal',
      version: 1,
      exportedAt: new Date().toISOString(),
      records: listRecords()
    },
    null,
    2
  )
}

/**
 * 从 JSON 文本导入记录。
 * mode = 'merge'（默认）合并，同 id 保留较新；mode = 'replace' 覆盖全部。
 * 返回 { imported, total }；格式非法时抛出带中文提示的 Error。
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
