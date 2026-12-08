/**
 * 正文草稿的「每日三问」模板处理：
 * 可插入 / 取消，取消时只移除标题骨架，保留用户在这些标题下写的内容。
 * （AI 小结已改为独立字段 `summary`，不再写入正文。）
 */

export const TEMPLATE_HEADINGS = ['## 今天做了什么', '## 学到了什么', '## 明天计划']

export const CONTENT_TEMPLATE = `${TEMPLATE_HEADINGS[0]}\n\n\n${TEMPLATE_HEADINGS[1]}\n\n\n${TEMPLATE_HEADINGS[2]}\n\n`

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
