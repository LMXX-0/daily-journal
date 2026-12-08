import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { listRecords } from './repo.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKUP_DIR = path.resolve(__dirname, '../data/backups')
const KEEP = 14
const DAY = 24 * 60 * 60 * 1000

function today() {
  return new Date().toISOString().slice(0, 10)
}

/** 把当前全部记录导出为 JSON 备份，并清理超出保留数的旧备份。 */
export async function backupOnce() {
  try {
    const records = await listRecords()
    fs.mkdirSync(BACKUP_DIR, { recursive: true })
    const dest = path.join(BACKUP_DIR, `journal-${today()}.json`)
    const payload = {
      app: 'daily-journal',
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
    }
    fs.writeFileSync(dest, JSON.stringify(payload, null, 2), 'utf-8')
    prune()
    return dest
  } catch (err) {
    console.warn('[backup] 备份失败：', err.message)
    return null
  }
}

function prune() {
  try {
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((name) => /^journal-\d{4}-\d{2}-\d{2}\.json$/.test(name))
      .sort()
    while (files.length > KEEP) {
      fs.unlinkSync(path.join(BACKUP_DIR, files.shift()))
    }
  } catch (err) {
    // 清理失败不影响主流程
  }
}

/** 启动时备份一次，之后每 24 小时备份一次。 */
export function startBackupSchedule() {
  backupOnce().catch(() => {})
  const timer = setInterval(() => {
    backupOnce().catch(() => {})
  }, DAY)
  if (typeof timer.unref === 'function') timer.unref()
  return timer
}
