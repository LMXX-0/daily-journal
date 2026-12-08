import express from 'express'
import helmet from 'helmet'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initDb } from './db.js'
import {
  countRecords,
  getReport,
  listRecords,
  listRecordsBetween,
  mergeRecords,
  removeOne,
  replaceAll,
  saveReport,
} from './repo.js'
import {
  getAiConfig,
  getAiPrompts,
  getS3Config,
  maskAiConfig,
  maskS3Config,
  saveAiConfig,
  saveAiPrompts,
  saveS3Config,
} from './config.js'
import { s3Ready, testS3, uploadToS3 } from './storage.js'
import {
  getTextBackupMeta,
  markTextBackupDirty,
  runTextBackup,
  startTextBackupSchedule,
} from './textbackup.js'
import {
  DEFAULT_PROMPTS,
  comment,
  generateReport,
  polish,
  suggestTags,
  testConnection,
} from './ai.js'
import { startBackupSchedule } from './backup.js'

// 读取 server/.env（Node 20.12+ 内置；文件不存在时忽略）
try {
  process.loadEnvFile()
} catch (err) {
  // 没有 .env 文件，使用默认配置
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3000
const WEB_DIST = path.resolve(__dirname, '../../web/dist')
const webBuilt = fs.existsSync(path.join(WEB_DIST, 'index.html'))

const app = express()

// 安全响应头：CSP 允许自身脚本、内联样式（Vue :style）与 data: 图片
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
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

// 图片上传（内存缓冲，最大 10MB）
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })

const MAX_RECORDS = 5000
const MAX_TITLE = 200
const MAX_CONTENT = 20000

/** 限制入库的记录数量与字段长度。 */
function sanitize(records) {
  return records
    .slice(0, MAX_RECORDS)
    .filter((record) => record && typeof record === 'object')
    .map((record) => ({
      ...record,
      title: String(record.title ?? '').slice(0, MAX_TITLE),
      content: String(record.content ?? '').slice(0, MAX_CONTENT),
      comment: String(record.comment ?? '').slice(0, MAX_CONTENT),
    }))
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// ---- 轻量 API ----
app.get(
  '/api/health',
  asyncHandler(async (req, res) => {
    let records = -1
    try {
      records = await countRecords()
    } catch (err) {
      records = -1
    }
    res.json({ status: 'up', storage: 'mysql', records, webBuilt, time: new Date().toISOString() })
  })
)

app.get('/api/version', (req, res) => {
  let version = '0.0.0'
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8'))
    version = pkg.version || version
  } catch (err) {
    // 读取失败时保留默认版本
  }
  res.json({ name: 'daily-journal', version })
})

// ---- 记录 API（MySQL 为权威存储）----
app.get(
  '/api/records',
  asyncHandler(async (req, res) => {
    res.json({ records: await listRecords() })
  })
)

// 合并写入（单条写穿：新建/编辑）
app.put(
  '/api/records',
  asyncHandler(async (req, res) => {
    const incoming = sanitize(Array.isArray(req.body && req.body.records) ? req.body.records : [])
    const records = await mergeRecords(incoming)
    markTextBackupDirty()
    res.json({ records, total: records.length })
  })
)

// 全量替换（启动同步）
app.post(
  '/api/records/replace',
  asyncHandler(async (req, res) => {
    const incoming = sanitize(Array.isArray(req.body && req.body.records) ? req.body.records : [])
    await replaceAll(incoming)
    markTextBackupDirty()
    const records = await listRecords()
    res.json({ records, total: records.length })
  })
)

// 删除单条
app.delete(
  '/api/records/:id',
  asyncHandler(async (req, res) => {
    const total = await removeOne(req.params.id)
    markTextBackupDirty()
    res.json({ ok: true, total })
  })
)

// ---- 大模型：生成评论（原「摘要」）----
app.post(
  '/api/ai/comment',
  asyncHandler(async (req, res) => {
    const content = typeof req.body?.content === 'string' ? req.body.content : ''
    if (!content.trim()) {
      res.status(400).json({ message: '内容为空' })
      return
    }
    const prompts = await getAiPrompts()
    res.json(await comment(content, await getAiConfig(), prompts.comment))
  })
)

// ---- 大模型：润色正文 ----
app.post(
  '/api/ai/polish',
  asyncHandler(async (req, res) => {
    const content = typeof req.body?.content === 'string' ? req.body.content : ''
    if (!content.trim()) {
      res.status(400).json({ message: '内容为空' })
      return
    }
    const prompts = await getAiPrompts()
    res.json(await polish(content, await getAiConfig(), prompts.polish))
  })
)

// ---- 大模型：推荐标签 ----
app.post(
  '/api/ai/tags',
  asyncHandler(async (req, res) => {
    const content = typeof req.body?.content === 'string' ? req.body.content : ''
    if (!content.trim()) {
      res.status(400).json({ message: '内容为空' })
      return
    }
    const prompts = await getAiPrompts()
    res.json(await suggestTags(content, await getAiConfig(), prompts.tags))
  })
)

// ---- 大模型：按日期区间生成周报/月报 ----
app.post(
  '/api/ai/report',
  asyncHandler(async (req, res) => {
    const from = typeof req.body?.from === 'string' ? req.body.from : ''
    const to = typeof req.body?.to === 'string' ? req.body.to : ''
    const label = typeof req.body?.label === 'string' ? req.body.label : ''
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      res.status(400).json({ message: '日期范围不合法' })
      return
    }
    const records = await listRecordsBetween(from, to)
    const prompts = await getAiPrompts()
    res.json(await generateReport(records, label, await getAiConfig(), prompts.report))
  })
)

// ---- 周报 / 月报：按周期存取（手动生成，可编辑后保存）----
function parseReportParams(req) {
  const type = String(req.params.type || '')
  const key = String(req.params.key || '')
  if (type !== 'week' && type !== 'month') return null
  if (!/^\d{4}-(W\d{2}|\d{2})$/.test(key)) return null
  return { type, key }
}

app.get(
  '/api/reports/:type/:key',
  asyncHandler(async (req, res) => {
    const params = parseReportParams(req)
    if (!params) {
      res.status(400).json({ message: '参数不合法' })
      return
    }
    const saved = await getReport(params.type, params.key)
    res.json({
      type: params.type,
      key: params.key,
      content: saved ? saved.content : '',
      updatedAt: saved ? saved.updatedAt : 0,
    })
  })
)

app.put(
  '/api/reports/:type/:key',
  asyncHandler(async (req, res) => {
    const params = parseReportParams(req)
    if (!params) {
      res.status(400).json({ message: '参数不合法' })
      return
    }
    const content =
      typeof req.body?.content === 'string' ? req.body.content.slice(0, MAX_CONTENT) : ''
    const saved = await saveReport(params.type, params.key, content)
    markTextBackupDirty()
    res.json({ type: params.type, key: params.key, ...saved })
  })
)

// ---- 文本云备份（全量 JSON → S3 backups/）----
app.get(
  '/api/backup/text',
  asyncHandler(async (req, res) => {
    res.json(await getTextBackupMeta())
  })
)

app.post(
  '/api/backup/text',
  asyncHandler(async (req, res) => {
    const result = await runTextBackup('manual')
    res.status(result.ok ? 200 : 400).json(result)
  })
)

// ---- 设置：AI 模型 ----
app.get(
  '/api/settings/ai',
  asyncHandler(async (req, res) => {
    res.json(maskAiConfig(await getAiConfig()))
  })
)

app.put(
  '/api/settings/ai',
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const saved = await saveAiConfig({
      baseUrl: body.baseUrl,
      apiKey: body.apiKey,
      model: body.model,
    })
    res.json(maskAiConfig(saved))
  })
)

// ---- 设置：AI 提示词 ----
app.get(
  '/api/settings/ai-prompts',
  asyncHandler(async (req, res) => {
    res.json({ prompts: await getAiPrompts(), defaults: DEFAULT_PROMPTS })
  })
)

app.put(
  '/api/settings/ai-prompts',
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const prompts = await saveAiPrompts(body)
    res.json({ prompts, defaults: DEFAULT_PROMPTS })
  })
)

// ---- 设置：图片存储（S3 兼容）----
app.get(
  '/api/settings/storage',
  asyncHandler(async (req, res) => {
    res.json(maskS3Config(await getS3Config()))
  })
)

app.put(
  '/api/settings/storage',
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const saved = await saveS3Config({
      endpoint: body.endpoint,
      region: body.region,
      bucket: body.bucket,
      accessKeyId: body.accessKeyId,
      secretAccessKey: body.secretAccessKey,
      publicBaseUrl: body.publicBaseUrl,
    })
    res.json(maskS3Config(saved))
  })
)

// ---- 测试连接（优先用表单里未保存的值，缺省回退到已保存配置）----
app.post(
  '/api/settings/ai/test',
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const saved = await getAiConfig()
    const cfg = {
      baseUrl: String(body.baseUrl || '').trim() || saved.baseUrl,
      apiKey: String(body.apiKey || '').trim() || saved.apiKey,
      model: String(body.model || '').trim() || saved.model,
    }
    res.json(await testConnection(cfg))
  })
)

app.post(
  '/api/settings/storage/test',
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    const saved = await getS3Config()
    const cfg = {
      endpoint: String(body.endpoint || '').trim() || saved.endpoint,
      region: String(body.region || '').trim() || saved.region,
      bucket: String(body.bucket || '').trim() || saved.bucket,
      accessKeyId: String(body.accessKeyId || '').trim() || saved.accessKeyId,
      secretAccessKey: String(body.secretAccessKey || '').trim() || saved.secretAccessKey,
    }
    res.json(await testS3(cfg))
  })
)

// ---- 图片上传到 S3 兼容对象存储 ----
app.post(
  '/api/upload',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ message: '没有收到文件' })
      return
    }
    const cfg = await getS3Config()
    if (!s3Ready(cfg)) {
      res.status(400).json({ message: 'S3 尚未配置，请先在设置中填写' })
      return
    }
    try {
      const result = await uploadToS3(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        cfg
      )
      res.json(result)
    } catch (err) {
      res.status(502).json({ message: `上传失败：${err.message}` })
    }
  })
)

// ---- 演示数据（demo/ 下的示例图片与 JSON，供测试导入）----
app.use('/demo', express.static(path.resolve(__dirname, '../../demo')))

// ---- 前端静态托管 ----
if (webBuilt) {
  app.use(express.static(WEB_DIST))
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(WEB_DIST, 'index.html'))
  })
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send('daily-journal: 前端尚未构建。请先执行 `cd web && npm run build`。')
  })
}

// 统一错误处理
app.use((err, _req, res, next) => {
  console.error('[api] 处理失败：', err.message)
  if (res.headersSent) return next(err)
  res.status(500).json({ message: err.message || '服务器内部错误' })
})

// 首次启动且数据库为空时，尝试从旧的 journal.json 迁移
async function migrateFromJsonIfEmpty() {
  try {
    if ((await countRecords()) > 0) return
    const file = path.resolve(__dirname, '../data/journal.json')
    if (!fs.existsSync(file)) return
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'))
    const records = Array.isArray(parsed.records) ? parsed.records : parsed
    if (!Array.isArray(records) || records.length === 0) return
    await replaceAll(sanitize(records))
    console.log(`[db] 已从 journal.json 迁移 ${records.length} 条记录`)
  } catch (err) {
    console.warn('[db] 从 journal.json 迁移失败：', err.message)
  }
}

try {
  await initDb()
  await migrateFromJsonIfEmpty()
} catch (err) {
  console.error('[db] 初始化失败：', err.message)
  console.error(
    '请确认 MySQL 已启动，并在 server/.env 配置 DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME。'
  )
  process.exit(1)
}

startBackupSchedule()
startTextBackupSchedule()

app.listen(PORT, () => {
  console.log(`[daily-journal] listening on http://localhost:${PORT}`)
  console.log(`[daily-journal] web dist: ${webBuilt ? 'found' : 'missing'}`)
})
