import { getPool } from './db.js'

function rowToRecord(row) {
  let tags = []
  try {
    const parsed = JSON.parse(row.tags || '[]')
    if (Array.isArray(parsed)) tags = parsed.map((tag) => String(tag))
  } catch (err) {
    tags = []
  }
  return {
    id: row.id,
    date: row.date,
    title: row.title || '',
    content: row.content || '',
    summary: row.summary || '',
    tags,
    createdAt: Number(row.created_at) || 0,
    updatedAt: Number(row.updated_at) || 0,
  }
}

function recordToRow(record) {
  return [
    record.id,
    record.date,
    record.title || '',
    record.content || '',
    record.summary || '',
    JSON.stringify(Array.isArray(record.tags) ? record.tags : []),
    Number(record.createdAt) || Date.now(),
    Number(record.updatedAt) || Date.now(),
  ]
}

export function sortRecords(records) {
  return [...records].sort((a, b) => {
    const byDate = String(b.date).localeCompare(String(a.date))
    if (byDate !== 0) return byDate
    return (b.updatedAt || 0) - (a.updatedAt || 0)
  })
}

const INSERT_SQL =
  'INSERT INTO journal_record (id, date, title, content, summary, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ' +
  'ON DUPLICATE KEY UPDATE date=VALUES(date), title=VALUES(title), content=VALUES(content), summary=VALUES(summary), tags=VALUES(tags), created_at=VALUES(created_at), updated_at=VALUES(updated_at)'

export async function listRecords() {
  const [rows] = await getPool().query(
    'SELECT id, date, title, content, summary, tags, created_at, updated_at FROM journal_record ORDER BY date DESC, updated_at DESC'
  )
  return rows.map(rowToRecord)
}

/** 查询某个日期区间内的记录（含首尾），按日期升序。 */
export async function listRecordsBetween(from, to) {
  const [rows] = await getPool().query(
    'SELECT id, date, title, content, summary, tags, created_at, updated_at FROM journal_record WHERE date >= ? AND date <= ? ORDER BY date ASC',
    [from, to]
  )
  return rows.map(rowToRecord)
}

export async function countRecords() {
  const [rows] = await getPool().query('SELECT COUNT(*) AS n FROM journal_record')
  return Number(rows[0].n) || 0
}

async function writeMany(records) {
  if (!records.length) return
  const pool = getPool()
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    for (const record of records) {
      await conn.query(INSERT_SQL, recordToRow(record))
    }
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

/** 按 id 合并（updatedAt 较新者胜），仅写入有变化的记录，返回合并后的全量。 */
export async function mergeRecords(incoming) {
  const existing = await listRecords()
  const byId = new Map(existing.map((record) => [record.id, record]))
  const changed = []
  for (const record of incoming) {
    const old = byId.get(record.id)
    if (!old || (record.updatedAt || 0) >= (old.updatedAt || 0)) {
      byId.set(record.id, record)
      changed.push(record)
    }
  }
  await writeMany(changed)
  return sortRecords([...byId.values()])
}

/** 全量替换（同步用，事务内先清空再写入）。 */
export async function replaceAll(records) {
  const pool = getPool()
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query('DELETE FROM journal_record')
    for (const record of records) {
      await conn.query(INSERT_SQL, recordToRow(record))
    }
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

export async function removeOne(id) {
  await getPool().query('DELETE FROM journal_record WHERE id = ?', [id])
  return countRecords()
}

// ---- 应用设置（键值）----

export async function getSetting(key) {
  const [rows] = await getPool().query('SELECT v FROM app_setting WHERE k = ?', [key])
  return rows.length ? rows[0].v : null
}

export async function setSetting(key, value) {
  await getPool().query(
    'INSERT INTO app_setting (k, v, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE v=VALUES(v), updated_at=VALUES(updated_at)',
    [key, value, Date.now()]
  )
}

// ---- 周报 / 月报（按周期保存）----

function reportId(periodType, periodKey) {
  return `${periodType}:${periodKey}`
}

export async function getReport(periodType, periodKey) {
  const [rows] = await getPool().query(
    'SELECT content, updated_at FROM journal_report WHERE id = ?',
    [reportId(periodType, periodKey)]
  )
  if (!rows.length) return null
  return { content: rows[0].content || '', updatedAt: Number(rows[0].updated_at) || 0 }
}

export async function saveReport(periodType, periodKey, content) {
  const updatedAt = Date.now()
  await getPool().query(
    'INSERT INTO journal_report (id, period_type, period_key, content, updated_at) VALUES (?, ?, ?, ?, ?) ' +
      'ON DUPLICATE KEY UPDATE content=VALUES(content), updated_at=VALUES(updated_at)',
    [reportId(periodType, periodKey), periodType, periodKey, content, updatedAt]
  )
  return { content, updatedAt }
}
