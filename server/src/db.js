import mysql from 'mysql2/promise'

let pool = null

function getBaseConfig() {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    // MySQL 8 默认 caching_sha2_password：非 TLS 的密码登录需要取一次服务端公钥
    allowPublicKeyRetrieval: true,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
  }
}

function getDbName() {
  return process.env.DB_NAME || 'daily_journal'
}

const RECORD_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS journal_record (
  id VARCHAR(64) NOT NULL,
  date CHAR(10) NOT NULL,
  title VARCHAR(200) NOT NULL DEFAULT '',
  content MEDIUMTEXT NOT NULL,
  comment MEDIUMTEXT NULL DEFAULT NULL,
  tags VARCHAR(500) NOT NULL DEFAULT '[]',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_date (date),
  KEY idx_updated_at (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`

const SETTING_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS app_setting (
  k VARCHAR(64) NOT NULL,
  v MEDIUMTEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (k)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`

const REPORT_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS journal_report (
  id VARCHAR(64) NOT NULL,
  period_type VARCHAR(8) NOT NULL,
  period_key VARCHAR(16) NOT NULL,
  content MEDIUMTEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_period (period_type, period_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`

/** 老库补列：缺列时 ALTER（幂等）。 */
async function ensureColumn(table, column, definition) {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
    [table, column]
  )
  if (Number(rows[0].n) > 0) return
  await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`)
}

/** 初始化数据库：确保库与表存在（幂等），返回连接池。 */
export async function initDb() {
  const dbName = getDbName()
  const base = getBaseConfig()

  const conn = await mysql.createConnection(base)
  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    )
  } finally {
    await conn.end()
  }

  pool = mysql.createPool({ ...base, database: dbName })
  await pool.query(RECORD_TABLE_SQL)
  await pool.query(SETTING_TABLE_SQL)
  await pool.query(REPORT_TABLE_SQL)
  // 老库迁移：summary 更名为 comment（幂等）
  const [columns] = await pool.query(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'journal_record'"
  )
  const names = new Set(columns.map((row) => row.COLUMN_NAME))
  if (names.has('summary') && !names.has('comment')) {
    await pool.query(
      'ALTER TABLE journal_record CHANGE COLUMN summary comment MEDIUMTEXT NULL DEFAULT NULL'
    )
  }
  await ensureColumn('journal_record', 'comment', 'MEDIUMTEXT NULL DEFAULT NULL')
  return pool
}

export function getPool() {
  if (!pool) throw new Error('数据库尚未初始化')
  return pool
}

export async function closeDb() {
  if (pool) {
    await pool.end()
    pool = null
  }
}
