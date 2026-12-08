import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DATA_FILE } from './store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKUP_DIR = path.resolve(__dirname, '../data/backups')
const KEEP = 14
const DAY = 24 * 60 * 60 * 1000

function today() {
  return new Date().toISOString().slice(0, 10)
}

/** 把当前 journal.json 复制到 backups/journal-YYYY-MM-DD.json，并清理超出保留数的旧备份。 */
export function backupOnce() {
  try {
    if (!fs.existsSync(DATA_FILE)) return null
    fs.mkdirSync(BACKUP_DIR, { recursive: true })
    const dest = path.join(BACKUP_DIR, `journal-${today()}.json`)
    fs.copyFileSync(DATA_FILE, dest)
    prune()
    return dest
  } catch (err) {
    console.warn('[backup] 备份失败', err)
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

/** 启动时备份一次，之后每 24 小时备份一次（仅保留最近 KEEP 天）。 */
export function startBackupSchedule() {
  backupOnce()
  const timer = setInterval(backupOnce, DAY)
  if (typeof timer.unref === 'function') timer.unref()
  return timer
}
