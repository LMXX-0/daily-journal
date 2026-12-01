import { beforeEach, describe, expect, it } from 'vitest'
import { appSettings, initSettings, setMarkdownEnabled } from './settings'

describe('settings: Markdown 开关', () => {
  beforeEach(() => {
    localStorage.clear()
    appSettings.markdown = true
  })

  it('默认开启', () => {
    initSettings()
    expect(appSettings.markdown).toBe(true)
  })

  it('关闭后持久化，重新初始化仍为关闭', () => {
    setMarkdownEnabled(false)
    expect(appSettings.markdown).toBe(false)
    appSettings.markdown = true
    initSettings()
    expect(appSettings.markdown).toBe(false)
  })

  it('写入值布尔化', () => {
    setMarkdownEnabled(1)
    expect(appSettings.markdown).toBe(true)
    setMarkdownEnabled(0)
    expect(appSettings.markdown).toBe(false)
  })
})
