import { describe, expect, it } from 'vitest'
import { applyTemplate, hasTemplate, stripTemplate } from './draft'

describe('每日三问模板', () => {
  it('插入后可识别为已启用', () => {
    const text = applyTemplate('')
    expect(hasTemplate(text)).toBe(true)
    expect(text).toContain('## 今天做了什么')
  })

  it('取消模板后标题消失，用户写的内容保留', () => {
    const text = '## 今天做了什么\n\n写了点东西\n\n## 学到了什么\n\n\n## 明天计划\n'
    const stripped = stripTemplate(text)
    expect(hasTemplate(stripped)).toBe(false)
    expect(stripped).toContain('写了点东西')
  })

  it('追加到已有正文时保持前置内容', () => {
    const text = applyTemplate('先写了一句')
    expect(text.startsWith('先写了一句')).toBe(true)
    expect(hasTemplate(text)).toBe(true)
  })
})
