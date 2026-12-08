import { reactive } from 'vue'
import { getSettings, saveSettings } from './journal'
import { DEFAULT_TEMPLATE } from '../utils/draft'
import { DEFAULT_MD_TAGS, MD_FEATURES } from '../utils/md-features'

/** 应用级偏好（本地缓存）：Markdown 开关 + 写记录模板 + 逐项 Markdown 标签开关 */
export const appSettings = reactive({
  markdown: true,
  template: DEFAULT_TEMPLATE,
  mdTags: { ...DEFAULT_MD_TAGS },
})

export function initSettings() {
  const saved = getSettings()
  appSettings.markdown = saved.markdown !== false
  appSettings.template = typeof saved.template === 'string' ? saved.template : DEFAULT_TEMPLATE
  const savedTags = saved.mdTags && typeof saved.mdTags === 'object' ? saved.mdTags : {}
  for (const { key } of MD_FEATURES) {
    appSettings.mdTags[key] = savedTags[key] !== false
  }
}

export function setMarkdownEnabled(enabled) {
  appSettings.markdown = Boolean(enabled)
  saveSettings({ markdown: appSettings.markdown })
}

/** 保存自定义模板（空字符串表示不使用模板） */
export function setTemplate(text) {
  appSettings.template = String(text ?? '')
  saveSettings({ template: appSettings.template })
}

/** 恢复默认「每日三问」模板 */
export function resetTemplate() {
  setTemplate(DEFAULT_TEMPLATE)
}

/** 启用/禁用某一个 Markdown 标签 */
export function setMdTag(key, enabled) {
  if (!(key in appSettings.mdTags)) return
  appSettings.mdTags[key] = Boolean(enabled)
  saveSettings({ mdTags: { ...appSettings.mdTags } })
}

/** 一键全部启用 / 全部禁用 */
export function setAllMdTags(enabled) {
  for (const { key } of MD_FEATURES) {
    appSettings.mdTags[key] = Boolean(enabled)
  }
  saveSettings({ mdTags: { ...appSettings.mdTags } })
}

/** 被禁用的标签功能 key 列表，供 renderMarkdown 使用 */
export function getDisabledMdTags() {
  return MD_FEATURES.filter((item) => !appSettings.mdTags[item.key]).map((item) => item.key)
}
