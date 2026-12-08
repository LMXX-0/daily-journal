import { describe, expect, it } from 'vitest'
import {
  AI_SUMMARY_HEADING,
  applyAiSummary,
  applyTemplate,
  hasTemplate,
  stripAiSummary,
  stripTemplate,
} from './draft'

const count = (text, keyword) => text.split(keyword).length - 1

describe('AI 小结幂等', () => {
  it('首次生成后只有一段小结', () => {
    const once = applyAiSummary('今天的正文内容', '第一次总结')
    expect(count(once, AI_SUMMARY_HEADING)).toBe(1)
    expect(once).toContain('第一次总结')
  })

  it('再次生成是覆盖而不是追加', () => {
    const once = applyAiSummary('今天的正文内容', '第一次总结')
    const twice = applyAiSummary(once, '第二次总结')
    expect(count(twice, AI_SUMMARY_HEADING)).toBe(1)
    expect(twice).toContain('第二次总结')
    expect(twice).not.toContain('第一次总结')
  })

  it('小结不会污染正文：strip 后还原原文', () => {
    const once = applyAiSummary('正文第一段', '小结')
    expect(stripAiSummary(once)).toBe('正文第一段')
  })
})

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
