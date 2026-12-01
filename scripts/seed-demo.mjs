/**
 * 测试用示例数据注入脚本。
 * 用法：node scripts/seed-demo.mjs
 * 说明：向 server/data/journal.json 追加一批演示记录（按日期去重、幂等），
 *      不会覆盖已有记录；个人数据文件已被 .gitignore 排除。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_FILE = path.resolve(__dirname, '../server/data/journal.json')

const titles = [
  '晨跑五公里',
  '把周报交了',
  '读完了《人类简史》',
  '和同事吃了顿好的',
  '修好了那个 bug',
  '去公园散步',
  '整理了书架',
  '试了新菜谱',
  '看完一部电影',
  '写了一点代码',
  '下雨的一天',
  '复盘这周',
  '早睡了一次',
]

const contents = [
  '早上六点半出门，天还没完全亮，跑完出了一身汗，整个人都清醒了。',
  '上午把拖了两天的周报写完，顺手把下周的计划也列好了。',
  '午休时间看完了最后几十页，合上书有点不舍，准备再读一遍。',
  '和同事去了楼下的川菜馆，聊了很多工作以外的事，挺放松。',
  '排查了一个下午，最后发现是缓存没清，虽然有点气但总算解决了。',
  '傍晚去公园走了两圈，桂花开了，味道很好闻。',
  '把积灰的书按主题重新摆了一遍，空间一下清爽了不少。',
  '晚上照着视频做了番茄牛腩，味道居然还不错，下次少放点盐。',
  '看了一部很长的动画电影，画面很美，结尾有点仓促。',
  '把首页的加载速度优化了一下，从三秒降到了一秒出头。',
  '下了一整天雨，哪儿也没去，在家把积压的邮件回了。',
  '花半小时回顾了这一周，列出做得好的和需要改进的。',
  '十二点前就睡了，久违的早睡。',
]

const markdownSample =
  '# 十一月的最后一天\n\n今天把 **每日记录** 的 Markdown 预览做完了，顺便整理了清单：\n\n- 深色模式\n- PWA\n- Markdown 预览\n\n> 明天就是十二月了。'

const tagsPool = [
  ['运动'],
  ['工作'],
  ['阅读'],
  ['生活'],
  ['工作'],
  ['生活'],
  ['生活'],
  ['生活'],
  ['生活'],
  ['工作', '学习'],
  ['生活'],
  ['学习'],
  ['生活'],
]

// 近期连续 21 天（11-10 ~ 11-30），加上前面一些零散日期
const dates = []
for (let day = 10; day <= 30; day += 1) {
  dates.push(`2026-11-${String(day).padStart(2, '0')}`)
}
const scattered = [
  '2026-09-20',
  '2026-09-23',
  '2026-09-28',
  '2026-10-02',
  '2026-10-05',
  '2026-10-11',
  '2026-10-15',
  '2026-10-20',
  '2026-10-25',
  '2026-10-30',
  '2026-11-02',
  '2026-11-05',
]
dates.unshift(...scattered)

function readExisting() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    const records = Array.isArray(parsed.records) ? parsed.records : parsed
    return Array.isArray(records) ? records : []
  } catch (err) {
    return []
  }
}

const existing = readExisting()
const existingDates = new Set(existing.map((record) => record.date))
const records = [...existing]
let added = 0

dates.forEach((date, index) => {
  if (existingDates.has(date)) return
  const ts = Date.parse(`${date}T09:00:00+08:00`)
  records.push({
    id: `seed-${date}`,
    date,
    title: titles[index % titles.length],
    content: date === '2026-11-30' ? markdownSample : contents[index % contents.length],
    tags: tagsPool[index % tagsPool.length],
    createdAt: ts,
    updatedAt: ts,
  })
  added += 1
})

fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
fs.writeFileSync(DATA_FILE, JSON.stringify({ records }, null, 2), 'utf-8')
console.log(`added ${added} seed records, total ${records.length}`)
