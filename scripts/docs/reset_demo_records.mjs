/**
 * 把指定日期的记录恢复成 demo/records.json 里的原始内容（录制演示视频前后用）。
 * 用法：node scripts/docs/reset_demo_records.mjs 2026-12-03 2026-12-07
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const dates = process.argv.slice(2)
if (!dates.length) {
  console.error('用法：node scripts/docs/reset_demo_records.mjs 2026-12-03 ...')
  process.exit(1)
}

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'demo', 'records.json'), 'utf8'))
const demo = (Array.isArray(raw) ? raw : raw.records).filter((r) => dates.includes(r.date))
if (!demo.length) throw new Error('demo/records.json 里没有这些日期')

const server = await fetch('http://localhost:3000/api/records').then((r) => r.json())
const current = server.records || []
const now = Date.now()

const records = demo.map((item) => {
  const existing = current.find((r) => r.date === item.date)
  return {
    ...item,
    id: existing?.id || item.id,
    createdAt: existing?.createdAt || item.createdAt || now,
    updatedAt: now,
    comment: '',
  }
})

const res = await fetch('http://localhost:3000/api/records', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ records }),
})
console.log('restored', records.map((r) => r.date).join(', '), res.status)
