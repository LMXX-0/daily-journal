import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3000
const WEB_DIST = path.resolve(__dirname, '../../web/dist')
const webBuilt = fs.existsSync(path.join(WEB_DIST, 'index.html'))

const app = express()
app.use(express.json())

// ---- 轻量 API ----
app.get('/api/health', (req, res) => {
  res.json({
    status: 'up',
    storage: 'localStorage',
    webBuilt,
    time: new Date().toISOString()
  })
})

app.get('/api/version', (req, res) => {
  let version = '0.0.0'
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8')
    )
    version = pkg.version || version
  } catch (err) {
    // 读取失败时保留默认版本，不影响服务
  }
  res.json({ name: 'daily-journal', version })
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
