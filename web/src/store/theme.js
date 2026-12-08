import { ref } from 'vue'
import { getSettings, saveSettings } from './journal'

const DARK_CLASS = 'dark'

/** 当前是否为深色模式（响应式） */
export const isDark = ref(false)

/** 可选配色主题（key 对应 style.css 里的 html[data-theme]） */
export const THEMES = [
  {
    key: 'indigo',
    label: '靛蓝',
    accent: '#409eff',
    preview: 'linear-gradient(135deg, #409eff 0%, #ecf5ff 100%)',
  },
  {
    key: 'mist',
    label: '晨雾',
    accent: '#3b82f6',
    preview: 'linear-gradient(135deg, #3b82f6 0%, #e9f7f3 100%)',
  },
  {
    key: 'sunrise',
    label: '暖阳',
    accent: '#f59e0b',
    preview: 'linear-gradient(135deg, #f59e0b 0%, #ffeef1 100%)',
  },
  {
    key: 'mint',
    label: '薄荷',
    accent: '#10b981',
    preview: 'linear-gradient(135deg, #10b981 0%, #eaf6ff 100%)',
  },
  {
    key: 'dusk',
    label: '暮紫',
    accent: '#8b5cf6',
    preview: 'linear-gradient(135deg, #8b5cf6 0%, #eef3ff 100%)',
  },
  {
    key: 'graphite',
    label: '石墨',
    accent: '#64748b',
    preview: 'linear-gradient(135deg, #64748b 0%, #f6f7f9 100%)',
  },
]

export const DEFAULT_COLOR_THEME = 'indigo'

/** 当前配色主题 */
export const colorTheme = ref(DEFAULT_COLOR_THEME)

function applyColorTheme(key) {
  const found = THEMES.find((item) => item.key === key) || THEMES[0]
  colorTheme.value = found.key
  document.documentElement.dataset.theme = found.key
}

function applyTheme(dark) {
  isDark.value = dark
  document.documentElement.classList.toggle(DARK_CLASS, dark)
}

/** 初始化：配色主题 +（已保存偏好或跟随系统）深浅色 */
export function initTheme() {
  const settings = getSettings()
  applyColorTheme(settings.colorTheme || DEFAULT_COLOR_THEME)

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

/** 换配色主题并持久化 */
export function setColorTheme(key) {
  applyColorTheme(key)
  saveSettings({ colorTheme: colorTheme.value })
}

/** 切换深浅色并持久化偏好 */
export function toggleTheme() {
  const dark = !isDark.value
  applyTheme(dark)
  saveSettings({ theme: dark ? 'dark' : 'light' })
}
