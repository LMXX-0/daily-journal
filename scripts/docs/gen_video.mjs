/**
 * 录制《每日记录》演示视频：CDP 驱动 Chrome，边操作边按 ~10fps 截帧，
 * 再用 ffmpeg 合成 mp4（片头 / 正片 / 片尾）。
 *
 * 前置：Chrome 以 --remote-debugging-port=9333 --window-size=1440,900 启动，后端 3000 可用。
 * 运行：node scripts/docs/gen_video.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const CDP = 'http://127.0.0.1:9333'
const APP = 'http://localhost:3000'
const ROOT = path.resolve(import.meta.dirname, '..', '..')
const OUT_DIR = path.join(ROOT, 'docs', 'video')
const FRAMES = path.join(OUT_DIR, 'frames')
const FFMPEG = 'D:\\localai\\tools\\ffmpeg.exe'
const FPS = 10

fs.rmSync(FRAMES, { recursive: true, force: true })
fs.mkdirSync(FRAMES, { recursive: true })

const targets = await (await fetch(`${CDP}/json/list`)).json()
const page = targets.find((t) => t.type === 'page')
if (!page) throw new Error('没有可用的页面（先用 --remote-debugging-port=9333 启动 Chrome）')

const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})

let seq = 0
const pending = new Map()
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(msg.error.message))
    else resolve(msg.result)
  }
}

function send(method, params = {}) {
  const id = ++seq
  ws.send(JSON.stringify({ id, method, params }))
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.text)
  return res.result?.value
}

async function waitFor(expression, timeout = 12000, interval = 250) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (await evaluate(expression).catch(() => false)) return true
    await sleep(interval)
  }
  return false
}

async function rectOf(expression) {
  return evaluate(`(() => {
    const el = ${expression};
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`)
}

async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' })
  await sleep(60)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await sleep(40)
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
}

async function clickExpr(expression, label = '') {
  const rect = await rectOf(expression)
  if (!rect) throw new Error(`找不到可点击元素：${label || expression}`)
  await clickAt(rect.x, rect.y)
  await sleep(140)
}

/** 按文本找按钮 / 菜单项 / 色块并点击 */
async function clickText(text) {
  const expression = `(() => {
    const nodes = [...document.querySelectorAll('button, .el-button, .el-menu-item, .el-radio-button__inner, .theme-item')];
    const hits = nodes.filter((el) => {
      const t = (el.innerText || '').trim();
      const r = el.getBoundingClientRect();
      return t === ${JSON.stringify(text)} && r.width > 0 && r.height > 0;
    });
    return hits.length ? hits[hits.length - 1] : null;
  })()`
  await clickExpr(expression, text)
}

async function setCaption(text, opacity = '1') {
  await evaluate(`(() => {
    let el = document.getElementById('demo-caption');
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-caption';
      el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);'
        + 'background:rgba(18,30,50,.84);color:#fff;padding:10px 22px;border-radius:999px;'
        + 'font:600 16px/1.5 "Microsoft YaHei","微软雅黑",sans-serif;z-index:2147483647;'
        + 'box-shadow:0 8px 28px rgba(0,0,0,.28);pointer-events:none;white-space:nowrap;'
        + 'transition:opacity .3s;';
      document.body.appendChild(el);
    }
    el.textContent = ${JSON.stringify(text)};
    el.style.opacity = ${JSON.stringify(opacity)};
  })()`)
}

async function goto(url) {
  await send('Page.navigate', { url })
  await sleep(500)
  await waitFor(`!!document.querySelector('.side-menu')`, 15000)
}

// ---------- 截帧 ----------
let recording = false
let frameNo = 0
async function captureLoop() {
  while (recording) {
    const started = Date.now()
    try {
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })
      fs.writeFileSync(path.join(FRAMES, `frame-${String(frameNo).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'))
      frameNo++
    } catch (err) {
      await sleep(120)
    }
    const cost = Date.now() - started
    await sleep(Math.max(0, Math.round(1000 / FPS) - cost))
  }
}

// ---------- 演示流程 ----------
async function run() {
  await send('Page.enable')
  await send('Runtime.enable')
  await goto(`${APP}/day/2026-12-08`)
  await waitFor(`!!document.querySelector('.day-card, .page-title')`, 15000)
  await sleep(1200)

  const size = await evaluate('({ w: window.innerWidth, h: window.innerHeight })')
  console.log('viewport', size)

  recording = true
  const capture = captureLoop()

  try {
    await setCaption('每日记录 Daily Journal · 功能演示')
    await sleep(2000)

    // 1) 日期面板：切到 12-03
    await setCaption('日视图：点日期可切换任意一天')
    await clickExpr(
      `document.querySelector('.day-date-btn') || [...document.querySelectorAll('button')].find((b) => /\\d+月\\d+日/.test(b.innerText))`,
      '日期按钮'
    )
    await sleep(1500)
    await clickExpr(`[...document.querySelectorAll('.picker-cell')].find((c) => c.innerText.trim() === '3')`, '日期 3')
    await sleep(1600)

    // 2) 编辑页
    await setCaption('编辑：标题 / 标签 / 正文 / AI 工具')
    await clickText('编辑')
    await waitFor(`!!document.querySelector('.content-editor textarea')`, 10000)
    await sleep(1200)
    await evaluate(`(() => {
      const ta = document.querySelector('.content-editor textarea');
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
      return true;
    })()`)
    await send('Input.insertText', { text: '\n\n今天也记一笔，慢慢写。' })
    await sleep(1000)

    // 3) AI 标签
    const tagsBefore = await evaluate(`document.querySelectorAll('.tag-list .el-tag').length`)
    await setCaption('AI 标签：自动推荐，最多 4 个')
    await clickText('AI 标签')
    await waitFor(`document.querySelectorAll('.tag-list .el-tag').length > ${tagsBefore}`, 15000)
    await sleep(1400)

    // 4) AI 评论
    await setCaption('AI 评论：独立字段，可收起')
    await clickText('AI 评论')
    const commentOk = await waitFor(
      `(() => { const el = document.querySelector('.comment-block textarea'); return el && el.value.trim().length > 0 })()`,
      20000
    )
    if (!commentOk) await setCaption('AI 评论：未配置模型时会走规则降级')
    await sleep(1800)

    // 5) 保存
    await setCaption('保存：写入 MySQL，并回写本地缓存')
    await clickText('保存')
    await waitFor(`location.pathname === '/all'`, 10000)
    await sleep(1800)

    // 6) 日历
    await setCaption('日历：月 / 周视图切换')
    await clickText('日历视图')
    await waitFor(`!!document.querySelector('.calendar-card, .month-nav')`, 10000)
    await sleep(1600)
    await clickExpr(`[...document.querySelectorAll('.el-radio-button__inner')].find((e) => e.innerText.trim() === '周')`, '周')
    await sleep(2000)

    // 7) 统计
    await setCaption('统计：连续天数、打卡热力图、分布')
    await clickText('统计')
    await sleep(2600)

    // 8) 标签
    await setCaption('标签页：全部标签与最近记录')
    await clickText('标签')
    await sleep(2000)

    // 9) 设置 + 主题
    await setCaption('设置：按功能分三个标签页')
    await clickText('设置')
    await waitFor(`!!document.querySelector('.settings-view')`, 10000)
    await sleep(1700)
    await setCaption('一键换主题：全站配色跟随')
    await clickText('薄荷')
    await sleep(2600)

    await setCaption('谢谢观看 · 每日记录 Daily Journal')
    await sleep(1900)
    await setCaption('', '0')
    await sleep(400)
  } finally {
    recording = false
    await capture
  }

  console.log('frames', frameNo)
  return size
}

const size = await run()

// ---------- 合成视频 ----------
const introPng = 'C:\\Users\\xie\\AppData\\Local\\Temp\\dj-render2\\幻灯片1.PNG'
const outroPng = 'C:\\Users\\xie\\AppData\\Local\\Temp\\dj-render2\\幻灯片16.PNG'
const even = (n) => (n % 2 === 0 ? n : n - 1)
const W = even(size.w)
const H = even(size.h)
const pad = `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=white,setsar=1`

const intro = path.join(OUT_DIR, 'intro.mp4')
const outro = path.join(OUT_DIR, 'outro.mp4')
const body = path.join(OUT_DIR, 'body.mp4')
const listFile = path.join(OUT_DIR, 'concat.txt')
const finalOut = path.join(ROOT, 'docs', '每日记录-演示视频.mp4')

const runFfmpeg = (args) => {
  const res = spawnSync(FFMPEG, args, { encoding: 'utf8' })
  if (res.status !== 0) throw new Error(`ffmpeg 失败：${res.stderr?.slice(-600)}`)
}

runFfmpeg(['-y', '-loop', '1', '-t', '3', '-i', introPng, '-vf', `${pad},fade=t=in:st=0:d=0.6,fade=t=out:st=2.4:d=0.6`, '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', intro])
runFfmpeg(['-y', '-loop', '1', '-t', '3', '-i', outroPng, '-vf', `${pad},fade=t=in:st=0:d=0.6,fade=t=out:st=2.4:d=0.6`, '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', outro])
runFfmpeg(['-y', '-framerate', String(FPS), '-i', path.join(FRAMES, 'frame-%05d.jpg'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1', '-r', '30', '-c:v', 'libx264', '-crf', '22', '-pix_fmt', 'yuv420p', body])

fs.writeFileSync(listFile, [intro, body, outro].map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'))
runFfmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', finalOut])

const stat = fs.statSync(finalOut)
console.log('video', finalOut, Math.round(stat.size / 1024), 'KB')
ws.close()
