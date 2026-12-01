/**
 * Markdown 渲染（marked）+ HTML 消毒（DOMPurify），用于编辑页预览。
 * 仅在编辑页按需加载，不进入列表页初始包。
 */
import { marked } from 'marked'
import DOMPurify from 'dompurify'

marked.setOptions({ gfm: true, breaks: true })

export function renderMarkdown(text) {
  const source = String(text || '')
  if (!source.trim()) return ''
  const html = marked.parse(source)
  return DOMPurify.sanitize(html)
}
