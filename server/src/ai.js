const DEFAULT_BASE = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const DEFAULT_MODEL = 'qwen-plus'

/** 无大模型时的规则摘要：清理 Markdown 后取前 100 字。 */
function fallbackSummary(content) {
  const text = String(content || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return ''
  return text.length > 100 ? `${text.slice(0, 100)}…` : text
}

/**
 * 生成正文摘要。配置了 AI_API_KEY（或 DASHSCOPE_API_KEY）时调用 OpenAI 兼容接口，
 * 否则降级为规则摘要（degraded = true）。
 */
export async function summarize(content) {
  const text = String(content || '').trim()
  if (!text) return { summary: '', degraded: false }

  const apiKey = process.env.AI_API_KEY || process.env.DASHSCOPE_API_KEY || ''
  if (!apiKey) {
    return { summary: fallbackSummary(text), degraded: true }
  }

  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_BASE).replace(/\/$/, '')
  const model = process.env.AI_MODEL || DEFAULT_MODEL
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content:
              '你是中文写作助手。请用不超过 3 句话总结下面这段日记的要点，不要复述细节，直接输出总结文字。',
          },
          { role: 'user', content: text.slice(0, 6000) },
        ],
        temperature: 0.3,
      }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const summary = String(data?.choices?.[0]?.message?.content || '').trim()
    if (!summary) throw new Error('空响应')
    return { summary, degraded: false }
  } catch (err) {
    console.warn('[ai] 调用失败，降级为规则摘要：', err.message)
    return { summary: fallbackSummary(text), degraded: true }
  } finally {
    clearTimeout(timer)
  }
}
