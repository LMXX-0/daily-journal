import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
/** 记录数据文件（权威存储，已被 .gitignore 排除，不会上传 GitHub） */
export const DATA_FILE = path.resolve(__dirname, '../data/journal.json')

function isRecordLike(record) {
  return (
    record &&
    typeof record === 'object' &&
    typeof record.id === 'string' &&
    record.id &&
    typeof record.date === 'string' &&
    record.date
  )
}

export function sortRecords(records) {
  return [...records].sort((a, b) => {
    const byDate = String(b.date).localeCompare(String(a.date))
    if (byDate !== 0) return byDate
    return (b.updatedAt || 0) - (a.updatedAt || 0)
  })
}

/** 读取记录；文件不存在或损坏时返回空数组，绝不让服务崩溃。 */
export function readStore() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    const records = Array.isArray(parsed.records) ? parsed.records : parsed
    return sortRecords((Array.isArray(records) ? records : []).filter(isRecordLike))
  } catch (err) {
    return []
  }
}

/** 原子写入：先写临时文件再改名，避免写入中途崩溃产生半截文件。 */
export function writeStore(records) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
  const tmp = `${DATA_FILE}.tmp`
  fs.writeFileSync(tmp, JSON.stringify({ records: sortRecords(records) }, null, 2), 'utf-8')
  fs.renameSync(tmp, DATA_FILE)
}

/** 合并（按 id，updatedAt 较新者胜），用于单条写穿。 */
export function mergeRecords(base, incoming) {
  const byId = new Map()
  for (const record of base) byId.set(record.id, record)
  for (const record of incoming.filter(isRecordLike)) {
    const existing = byId.get(record.id)
    if (!existing || (record.updatedAt || 0) >= (existing.updatedAt || 0)) {
      byId.set(record.id, record)
    }
  }
  return sortRecords([...byId.values()])
}

/** 全量替换（同步时客户端下发权威集合）。 */
export function replaceRecords(records) {
  const next = sortRecords(records.filter(isRecordLike))
  writeStore(next)
  return next
}

export function removeOne(id) {
  const next = readStore().filter((record) => record.id !== id)
  writeStore(next)
  return next
}
