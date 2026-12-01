import { describe, expect, it } from 'vitest'
import { stripMarkdown } from './markdown-text'
import { renderMarkdown } from './markdown'

describe('markdown：纯文本摘要', () => {
  it('去掉常见标记但保留文字', () => {
    expect(stripMarkdown('# 标题')).toBe('标题')
    expect(stripMarkdown('**加粗**')).toBe('加粗')
    expect(stripMarkdown('`code`')).toBe('code')
    expect(stripMarkdown('- 列表项')).toBe('列表项')
  })

  it('保留日期中的连字符', () => {
    expect(stripMarkdown('2026-12-01')).toBe('2026-12-01')
  })

  it('空值返回空串', () => {
    expect(stripMarkdown('')).toBe('')
    expect(stripMarkdown(null)).toBe('')
  })
})

describe('markdown：渲染', () => {
  it('渲染加粗并消去标题标记', () => {
    const html = renderMarkdown('# 标题\n\n**加粗**')
    expect(html).toContain('加粗')
    expect(html).toContain('<strong>加粗</strong>')
    expect(html).not.toContain('#')
  })

  it('空内容返回空串', () => {
    expect(renderMarkdown('   ')).toBe('')
  })

  it('消毒危险属性（防 XSS）', () => {
    const html = renderMarkdown('<img src="x" onerror="alert(1)">')
    expect(html).not.toContain('onerror')
  })
})
