import { getPool } from './db.js'
import { getS3Config, getTextBackupState, saveTextBackupState } from './config.js'
import { putObject, s3Ready } from './storage.js'

const DEBOUNCE_MS = 5 * 60 * 1000
const DAILY_MS = 24 * 60 * 60 * 1000
const START_DELAY_MS = 60 * 1000

let timer = null
let running = false

function stamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(
    d.getMinutes()
  )}`
}

function parseTags(raw) {
  try {
    const parsed = JSON.parse(raw || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    return []
  }
}

/** 导出全部文本数据（记录 + 周报月报）。 */
async function dumpText() {
  const pool = getPool()
  const [records] = await pool.query(
    'SELECT id, date, title, content, tags, comment, created_at, updated_at FROM journal_record ORDER BY date ASC'
  )
  const [reports] = await pool.query(
    'SELECT period_type, period_key, content, updated_at FROM journal_report ORDER BY period_type, period_key'
  )
  return {
    app: 'daily-journal',
    version: 1,
    exportedAt: new Date().toISOString(),
    records: records.map((row) => ({
      id: row.id,
      date: row.date,
      title: row.title || '',
      content: row.content || '',
      tags: parseTags(row.tags),
      comment: row.comment || '',
      createdAt: Number(row.created_at) || 0,
      updatedAt: Number(row.updated_at) || 0,
    })),
    reports: reports.map((row) => ({
      type: row.period_type,
      key: row.period_key,
      content: row.content || '',
      updatedAt: Number(row.updated_at) || 0,
    })),
  }
}

/** 立即把全量文本备份到 S3（backups/journal-时间.json + backups/journal-latest.json）。 */
export async function runTextBackup(reason = 'manual') {
  const cfg = await getS3Config()
  if (!s3Ready(cfg)) {
    return { ok: false, reason: 'unconfigured', message: '图片存储尚未配置，无法备份到云端' }
  }
  if (running) return { ok: false, reason: 'running', message: '备份正在进行中' }

  running = true
  try {
    const payload = await dumpText()
    const body = Buffer.from(JSON.stringify(payload, null, 2), 'utf8')
    const key = `backups/journal-${stamp()}.json`

    const latest = await putObject(body, 'backups/journal-latest.json', 'application/json', cfg)
    const archived = await putObject(body, key, 'application/json', cfg)

    const state = {
      at: Date.now(),
      key,
      url: archived.url,
      latestUrl: latest.url,
      records: payload.records.length,
      reports: payload.reports.length,
      bytes: body.length,
      reason,
      error: '',
    }
    await saveTextBackupState(state)
    return { ok: true, ...state }
  } catch (err) {
    const previous = await getTextBackupState().catch(() => ({}))
    await saveTextBackupState({ ...previous, error: err.message, reason }).catch(() => {})
    return { ok: false, reason: 'error', message: err.message }
  } finally {
    running = false
  }
}

/** 供设置页读取：最近一次备份状态 + 是否已配置存储。 */
export async function getTextBackupMeta() {
  const [cfg, state] = await Promise.all([getS3Config(), getTextBackupState()])
  return { ...state, configured: s3Ready(cfg) }
}

/** 数据变更后 5 分钟内合并成一次备份。 */
export function markTextBackupDirty() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    runTextBackup('auto').catch(() => {})
  }, DEBOUNCE_MS)
  if (typeof timer.unref === 'function') timer.unref()
}

/** 启动 60 秒后备份一次，之后每 24 小时一次。 */
export function startTextBackupSchedule() {
  const first = setTimeout(() => {
    runTextBackup('startup').catch(() => {})
  }, START_DELAY_MS)
  if (typeof first.unref === 'function') first.unref()

  const daily = setInterval(() => {
    runTextBackup('daily').catch(() => {})
  }, DAILY_MS)
  if (typeof daily.unref === 'function') daily.unref()
}
