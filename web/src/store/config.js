/**
 * 应用设置 API（AI 模型 / 图片存储），对应 server/src/index.js 的 /api/settings*。
 */

async function request(url, options = {}, timeout = 8000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      signal: controller.signal,
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.message || `请求失败（HTTP ${res.status}）`)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export function fetchAiConfig() {
  return request('/api/settings/ai')
}

export function saveAiConfig(payload) {
  return request('/api/settings/ai', { method: 'PUT', body: JSON.stringify(payload) })
}

export function fetchStorageConfig() {
  return request('/api/settings/storage')
}

export function saveStorageConfig(payload) {
  return request('/api/settings/storage', { method: 'PUT', body: JSON.stringify(payload) })
}

/** 测试 AI 模型连接（可传未保存的表单值） */
export function testAiConfig(payload = {}) {
  return request('/api/settings/ai/test', { method: 'POST', body: JSON.stringify(payload) }, 25000)
}

/** 测试图片存储连接（可传未保存的表单值） */
export function testStorageConfig(payload = {}) {
  return request(
    '/api/settings/storage/test',
    { method: 'POST', body: JSON.stringify(payload) },
    25000
  )
}

/** 上传图片到 S3（服务端转发），返回 { key, url } */
export async function uploadImage(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || `上传失败（HTTP ${res.status}）`)
  return data
}

/** 文本云备份：最近一次备份状态 */
export function fetchTextBackup() {
  return request('/api/backup/text')
}

/** 文本云备份：立即备份到 S3 */
export function runTextBackupNow() {
  return request('/api/backup/text', { method: 'POST' }, 30000)
}
