import mysql from 'mysql2/promise'

let pool = null

function getBaseConfig() {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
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
