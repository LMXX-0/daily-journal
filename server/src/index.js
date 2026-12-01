import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mergeRecords, readStore, removeOne, replaceRecords, writeStore } from './store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3000
const WEB_DIST = path.resolve(__dirname, '../../web/dist')
const webBuilt = fs.existsSync(path.join(WEB_DIST, 'index.html'))

const app = express()
app.use(express.json({ limit: '5mb' }))

// ---- 轻量 API ----
app.get('/api/health', (req, res) => {
  res.json({
    status: 'up',
    storage: 'server-file',
    records: readStore().length,
    webBuilt,
    time: new Date().toISOString()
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
  const incoming = Array.isArray(req.body && req.body.records) ? req.body.records : []
  const records = mergeRecords(readStore(), incoming)
  writeStore(records)
  res.json({ records, total: records.length })
})

// 全量替换（用于启动同步）
app.post('/api/records/replace', (req, res) => {
  const incoming = Array.isArray(req.body && req.body.records) ? req.body.records : []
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
    res
      .type('text/plain')
      .send('daily-journal: 前端尚未构建。请先执行 `cd web && npm run build`。')
  })
}

app.listen(PORT, () => {
  console.log(`[daily-journal] listening on http://localhost:${PORT}`)
  console.log(`[daily-journal] web dist: ${webBuilt ? 'found' : 'missing'}`)
})
