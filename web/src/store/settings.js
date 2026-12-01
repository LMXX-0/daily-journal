import { reactive } from 'vue'
import { getSettings, saveSettings } from './journal'

/** 应用级偏好（当前只有 Markdown 开关，默认开启） */
export const appSettings = reactive({
  markdown: true,
})

export function initSettings() {
  const saved = getSettings()
  appSettings.markdown = saved.markdown !== false
}

export function setMarkdownEnabled(enabled) {
  appSettings.markdown = Boolean(enabled)
  saveSettings({ markdown: appSettings.markdown })
}
