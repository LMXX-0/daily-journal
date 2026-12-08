/**
 * 服务端记录 API 封装（对应 server/src/index.js 的 /api/records*）。
 * 所有方法失败时抛出 Error，由调用方决定降级为「本地缓存」。
 */

const BASE = '/api/records'

async function request(url, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      signal: controller.signal,
    })
    if (!res.ok) {
      throw new Error(`请求失败（HTTP ${res.status}）`)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

/** 拉取全部记录 */
export function fetchRecords() {
  return request(BASE)
}

/** 合并写入（单条新建/编辑） */
export function putRecords(records) {
  return request(BASE, {
    method: 'PUT',
    body: JSON.stringify({ records }),
  })
}

/** 全量替换（启动同步） */
export function replaceRecords(records) {
  return request(`${BASE}/replace`, {
    method: 'POST',
    body: JSON.stringify({ records }),
  })
}

/** 删除单条 */
export function deleteRecord(id) {
  return request(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** 调用大模型生成评论（服务端未配置模型时会降级为规则评论） */
export function commentContent(content) {
  return request('/api/ai/comment', {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

/** 调用大模型润色正文（服务端未配置模型时只做空白整理） */
export function polishContent(content) {
  return request('/api/ai/polish', {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

/** 读取 AI 提示词（含默认值） */
export function fetchAiPrompts() {
  return request('/api/settings/ai-prompts')
}

/** 保存 AI 提示词；传空串表示恢复默认 */
export function saveAiPrompts(payload) {
  return request('/api/settings/ai-prompts', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

/** 调用大模型推荐标签（服务端未配置模型时降级为关键词匹配） */
export function suggestTags(content) {
  return request('/api/ai/tags', {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

/** 按日期区间生成周报/月报 */
export function generateReport(from, to, label) {
  return request('/api/ai/report', {
    method: 'POST',
    body: JSON.stringify({ from, to, label }),
  })
}

/** 读取某个周期已保存的报告（week: 2026-W50 / month: 2026-12） */
export function fetchSavedReport(periodType, periodKey) {
  return request(`/api/reports/${periodType}/${periodKey}`)
}

/** 保存某个周期的报告（可编辑后保存） */
export function saveReportContent(periodType, periodKey, content) {
  return request(`/api/reports/${periodType}/${periodKey}`, {
    method: 'PUT',
    body: JSON.stringify({ content }),
  })
}
