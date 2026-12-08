import { reactive } from 'vue'
import { getSettings, saveSettings } from './journal'
import { DEFAULT_TEMPLATE } from '../utils/draft'

/** 应用级偏好（本地缓存）：Markdown 开关 + 写记录模板 */
export const appSettings = reactive({
  markdown: true,
  template: DEFAULT_TEMPLATE,
})

export function initSettings() {
  const saved = getSettings()
  appSettings.markdown = saved.markdown !== false
  appSettings.template = typeof saved.template === 'string' ? saved.template : DEFAULT_TEMPLATE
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
