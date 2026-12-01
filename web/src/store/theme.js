import { ref } from 'vue'
import { getSettings, saveSettings } from './journal'

const DARK_CLASS = 'dark'

/** 当前是否为深色模式（响应式） */
export const isDark = ref(false)

function applyTheme(dark) {
  isDark.value = dark
  document.documentElement.classList.toggle(DARK_CLASS, dark)
}

/** 初始化：优先使用已保存偏好，否则跟随系统 */
export function initTheme() {
  const settings = getSettings()
  const saved = settings.theme
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved === 'dark')
    return
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  applyTheme(prefersDark)
}

/** 切换深浅色并持久化偏好 */
export function toggleTheme() {
  const dark = !isDark.value
  applyTheme(dark)
  saveSettings({ theme: dark ? 'dark' : 'light' })
}
