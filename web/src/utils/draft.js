/**
 * 正文草稿的「固定区块」处理：
 * - AI 小结：总是位于正文末尾，重复生成时整体覆盖（幂等）；
 * - 每日三问模板：可插入/取消，取消时只移除标题骨架，保留用户写下的内容。
 */

export const AI_SUMMARY_HEADING = '## AI 小结'

export const TEMPLATE_HEADINGS = ['## 今天做了什么', '## 学到了什么', '## 明天计划']

export const CONTENT_TEMPLATE = `${TEMPLATE_HEADINGS[0]}\n\n\n${TEMPLATE_HEADINGS[1]}\n\n\n${TEMPLATE_HEADINGS[2]}\n\n`

/** 去掉已有的 AI 小结区块（小结总在正文末尾） */
export function stripAiSummary(text) {
  const source = String(text || '')
  const index = source.indexOf(AI_SUMMARY_HEADING)
  return (index === -1 ? source : source.slice(0, index)).trimEnd()
}

/** 用新摘要覆盖旧摘要，保证正文里最多只有一段 AI 小结 */
export function applyAiSummary(text, summary) {
  const base = stripAiSummary(text)
  return `${base}\n\n${AI_SUMMARY_HEADING}\n\n${String(summary || '').trim()}\n`
}

export function hasTemplate(text) {
  return TEMPLATE_HEADINGS.some((heading) => String(text || '').includes(heading))
}

/** 移除模板骨架，保留用户在这些标题下写的内容 */
export function stripTemplate(text) {
  let result = String(text || '')
  for (const heading of TEMPLATE_HEADINGS) {
    result = result.split(heading).join('')
  }
  return result.replace(/\n{3,}/g, '\n\n').trim()
}

/** 追加模板（已有内容时另起一段） */
export function applyTemplate(text) {
  const base = String(text || '').trimEnd()
  return base ? `${base}\n\n${CONTENT_TEMPLATE}` : CONTENT_TEMPLATE
}
