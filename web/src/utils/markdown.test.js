import { describe, expect, it } from 'vitest'
import { stripMarkdown } from './markdown-text'
import { allowedTags } from './md-features'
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

describe('markdown：按标签开关渲染', () => {
  it('默认全部启用', () => {
    expect(allowedTags([])).toContain('img')
    expect(allowedTags([])).toContain('h2')
    expect(allowedTags([])).toContain('table')
  })

  it('禁用图片时不输出 img', () => {
    const html = renderMarkdown('![图](https://example.com/a.png)', { disabled: ['image'] })
    expect(html).not.toContain('<img')
    expect(html).not.toContain('a.png')
  })

  it('禁用加粗时保留文字、去掉 strong', () => {
    const html = renderMarkdown('**重点**', { disabled: ['bold'] })
    expect(html).not.toContain('<strong')
    expect(html).toContain('重点')
  })

  it('禁用标题时不再输出 h1/h2', () => {
    const html = renderMarkdown('## 小标题', { disabled: ['heading'] })
    expect(html).not.toMatch(/<h[1-6]/)
    expect(html).toContain('小标题')
  })

  it('禁用链接时保留文字、去掉 a', () => {
    const html = renderMarkdown('[站点](https://example.com)', { disabled: ['link'] })
    expect(html).not.toContain('<a ')
    expect(html).toContain('站点')
  })
})
