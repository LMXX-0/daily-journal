/**
 * 正文模板：默认「每日三问」，可在「设置 → 写记录模板」自定义。
 * - applyTemplate：把模板追加到正文末尾
 * - stripTemplate：移除模板骨架（默认模板会保留用户在标题下写的内容）
 * - hasTemplate：判断正文里是否已经用了模板
 */

export const DEFAULT_TEMPLATE_HEADINGS = ['## 今天做了什么', '## 学到了什么', '## 明天计划']

export const DEFAULT_TEMPLATE = `${DEFAULT_TEMPLATE_HEADINGS[0]}\n\n\n${DEFAULT_TEMPLATE_HEADINGS[1]}\n\n\n${DEFAULT_TEMPLATE_HEADINGS[2]}\n\n`

function normalize(value) {
  return String(value ?? '').trim()
}

export function isDefaultTemplate(template) {
  return normalize(template) === normalize(DEFAULT_TEMPLATE)
}

export function hasTemplate(text, template = DEFAULT_TEMPLATE) {
  const source = String(text ?? '')
  const body = normalize(template)
  if (!body) return false
  if (source.includes(body)) return true
  // 默认模板：即使标题下已经写了内容（整块不再完全匹配），也认作已启用
  if (!isDefaultTemplate(template)) return false
  return DEFAULT_TEMPLATE_HEADINGS.some((heading) => source.includes(heading))
}

/** 移除模板；默认模板只删标题骨架，保留用户写下的内容 */
export function stripTemplate(text, template = DEFAULT_TEMPLATE) {
  let result = String(text ?? '')
  const body = normalize(template)
  if (body) result = result.split(body).join('')
  if (isDefaultTemplate(template)) {
    for (const heading of DEFAULT_TEMPLATE_HEADINGS) {
      result = result.split(heading).join('')
    }
  }
  return result.replace(/\n{3,}/g, '\n\n').trim()
}

/** 追加模板（已有内容时另起一段）；模板为空时原样返回 */
export function applyTemplate(text, template = DEFAULT_TEMPLATE) {
  const base = String(text ?? '').trimEnd()
  const body = String(template ?? '').trimEnd()
  if (!body) return base
  return base ? `${base}\n\n${body}` : body
}
