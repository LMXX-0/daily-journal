/**
 * Markdown 渲染（marked）+ HTML 消毒（DOMPurify）。
 * 支持在设置里逐项启停标签：被关闭的标签在渲染后显式拆掉（保留文字），
 * 这样「禁用图片/链接」等开关是真正的渲染层屏蔽，而不是只改提示词。
 */
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { allowedTags } from './md-features'

export { MD_FEATURES, DEFAULT_MD_TAGS, allowedTags } from './md-features'

marked.setOptions({ gfm: true, breaks: true })

/** 把不允许的标签拆成纯文字（保留子节点），实现「禁用某个 md 标签」 */
function stripDisallowedTags(html, disabled) {
  if (!disabled.length || typeof DOMParser === 'undefined') return html
  const allowed = new Set(allowedTags(disabled))
  const doc = new DOMParser().parseFromString(`<div id="md-root">${html}</div>`, 'text/html')
  const root = doc.getElementById('md-root')
  if (!root) return html

  const walk = (parent) => {
    for (const child of Array.from(parent.children)) {
      walk(child)
      if (allowed.has(child.tagName.toLowerCase())) continue
      while (child.firstChild) parent.insertBefore(child.firstChild, child)
      parent.removeChild(child)
    }
  }
  walk(root)
  return root.innerHTML
}

export function renderMarkdown(text, { disabled = [] } = {}) {
  const source = String(text || '')
  if (!source.trim()) return ''
  const html = marked.parse(source)
  return DOMPurify.sanitize(stripDisallowedTags(html, disabled))
}
