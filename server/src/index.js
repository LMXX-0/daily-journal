import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mergeRecords, readStore, removeOne, replaceRecords, writeStore } from './store.js'
import { startBackupSchedule } from './backup.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3000
const WEB_DIST = path.resolve(__dirname, '../../web/dist')
const webBuilt = fs.existsSync(path.join(WEB_DIST, 'index.html'))

const app = express()

// 安全响应头：CSP 允许自身脚本、内联样式（Vue :style）与 data: 图片，贴合 SPA
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        manifestSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
)

// API 限流：每分钟最多 300 次
app.use(
  '/api/',
  rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false })
)

app.use(express.json({ limit: '5mb' }))

const MAX_RECORDS = 5000
const MAX_TITLE = 200
const MAX_CONTENT = 20000

/** 限制入库的记录数量与字段长度，避免异常大请求。 */
function sanitize(records) {
  return records
    .slice(0, MAX_RECORDS)
    .filter((record) => record && typeof record === 'object')
    .map((record) => ({
      ...record,
      title: String(record.title ?? '').slice(0, MAX_TITLE),
      content: String(record.content ?? '').slice(0, MAX_CONTENT),
    }))
}

// ---- 轻量 API ----
app.get('/api/health', (req, res) => {
  res.json({
    status: 'up',
    storage: 'server-file',
    records: readStore().length,
    webBuilt,
    time: new Date().toISOString(),
  })
})

app.get('/api/version', (req, res) => {
  let version = '0.0.0'
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8'))
    version = pkg.version || version
  } catch (err) {
    // 读取失败时保留默认版本，不影响服务
  }
  res.json({ name: 'daily-journal', version })
})

// ---- 记录 API（服务端文件为权威存储）----
app.get('/api/records', (req, res) => {
  res.json({ records: readStore() })
})

// 合并写入（用于单条写穿：新建/编辑）
app.put('/api/records', (req, res) => {
  const incoming = sanitize(Array.isArray(req.body && req.body.records) ? req.body.records : [])
  const records = mergeRecords(readStore(), incoming)
  writeStore(records)
  res.json({ records, total: records.length })
})

// 全量替换（用于启动同步）
app.post('/api/records/replace', (req, res) => {
  const incoming = sanitize(Array.isArray(req.body && req.body.records) ? req.body.records : [])
  const records = replaceRecords(incoming)
  res.json({ records, total: records.length })
})

// 删除单条
app.delete('/api/records/:id', (req, res) => {
  const records = removeOne(req.params.id)
  res.json({ ok: true, total: records.length })
})

// ---- 前端静态托管 ----
if (webBuilt) {
  app.use(express.static(WEB_DIST))
  // SPA 回退：非 /api 的 GET 一律返回 index.html
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(WEB_DIST, 'index.html'))
  })
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send('daily-journal: 前端尚未构建。请先执行 `cd web && npm run build`。')
  })
}

startBackupSchedule()

app.listen(PORT, () => {
  console.log(`[daily-journal] listening on http://localhost:${PORT}`)
  console.log(`[daily-journal] web dist: ${webBuilt ? 'found' : 'missing'}`)
})
