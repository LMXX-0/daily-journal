<template>
  <el-config-provider :locale="zhCn">
    <div class="app-shell">
      <header class="app-header">
        <div class="app-header__inner">
          <div class="app-header__left">
            <div class="brand" @click="$router.push('/')">
              <span class="brand__logo">📔</span>
              <span class="brand__name">每日记录</span>
              <span class="brand__sub">Daily Journal</span>
            </div>
            <nav class="app-nav">
              <router-link to="/" class="app-nav__item" :class="{ 'is-active': navActive.list }"
                >记录</router-link
              >
              <router-link
                to="/calendar"
                class="app-nav__item"
                :class="{ 'is-active': navActive.calendar }"
                >日历</router-link
              >
            </nav>
          </div>
          <div class="app-header__right">
            <span class="sync-status" :class="syncState.status" :title="syncTip" @click="resync">
              {{ syncText
              }}<span v-if="syncState.status === 'synced'" class="sync-count"
                >· {{ syncState.total }} 条</span
              >
            </span>
            <el-button
              class="theme-toggle"
              circle
              text
              :title="isDark ? '切换到浅色' : '切换到深色'"
              @click="toggleTheme"
            >
              {{ isDark ? '☀️' : '🌙' }}
            </el-button>
            <el-button
              class="settings-toggle"
              circle
              text
              title="设置"
              @click="settingsOpen = true"
            >
              ⚙️
            </el-button>
          </div>
        </div>
      </header>
      <main class="app-main">
        <router-view />
      </main>

      <el-dialog v-model="settingsOpen" title="设置" width="360px" align-center>
        <div class="settings-row">
          <div class="settings-row__label">
            <span>Markdown 编辑与预览</span>
            <small>关闭后正文按纯文本处理，不渲染 Markdown</small>
          </div>
          <el-switch :model-value="appSettings.markdown" @change="setMarkdownEnabled" />
        </div>
      </el-dialog>
    </div>
  </el-config-provider>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { runSync, syncState } from './store/sync'
import { initTheme, isDark, toggleTheme } from './store/theme'
import { appSettings, initSettings, setMarkdownEnabled } from './store/settings'

initTheme()
initSettings()

const settingsOpen = ref(false)
const route = useRoute()

const navActive = computed(() => ({
  list: route.path === '/' || route.path.startsWith('/edit'),
  calendar: route.path.startsWith('/calendar'),
}))

const syncText = computed(() => {
  if (syncState.status === 'synced') return '已同步'
  if (syncState.status === 'offline') return '离线'
  return '同步中…'
})

const syncTip = computed(() =>
  syncState.status === 'offline'
    ? '无法连接服务器，数据暂存本地，服务器恢复后会自动同步。点击重试。'
    : '数据已同步到服务器。点击重新同步。'
)

function resync() {
  runSync().catch(() => {})
}

onMounted(resync)
</script>

<style scoped>
.app-shell {
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: var(--page-surface);
  border-bottom: 1px solid var(--page-border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.app-header__inner {
  max-width: 880px;
  margin: 0 auto;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.app-header__left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.app-nav {
  display: flex;
  gap: 4px;
}

.app-nav__item {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 14px;
  color: var(--page-text-secondary);
  text-decoration: none;
  white-space: nowrap;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.app-nav__item:hover {
  background: var(--page-hover);
}

.app-nav__item.is-active {
  color: #409eff;
  background: var(--page-accent-soft);
  font-weight: 600;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  user-select: none;
}

.brand__logo {
  font-size: 22px;
}

.brand__name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.brand__sub {
  font-size: 12px;
  color: var(--page-text-secondary);
  margin-top: 4px;
}

.sync-status {
  font-size: 13px;
  padding: 4px 12px;
  border-radius: 999px;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.sync-status.syncing {
  color: #909399;
  background: var(--page-hover);
}

.sync-status.synced {
  color: #529b2e;
  background: rgba(82, 155, 46, 0.14);
}

.sync-status.offline {
  color: #e6a23c;
  background: rgba(230, 162, 60, 0.14);
}

.app-header__right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-toggle {
  font-size: 15px;
}

.settings-toggle {
  font-size: 15px;
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.settings-row__label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-row__label small {
  color: var(--page-text-secondary);
  font-size: 12px;
}

.app-main {
  flex: 1;
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  padding: 24px;
}

@media (max-width: 560px) {
  .app-header__inner {
    padding: 10px 12px;
    gap: 8px;
    flex-wrap: wrap;
  }

  .brand__sub {
    display: none;
  }

  .brand__logo {
    font-size: 18px;
  }

  .brand__name {
    font-size: 16px;
  }

  .app-header__left {
    gap: 8px;
    flex-wrap: wrap;
  }

  .app-nav__item {
    padding: 4px 8px;
    font-size: 13px;
  }

  .app-header__right {
    gap: 4px;
  }

  .sync-status {
    font-size: 12px;
    padding: 3px 8px;
  }

  /* 同步正常时隐藏徽标，保持顶栏干净；离线/同步中才显示 */
  .sync-status.synced {
    display: none;
  }

  .sync-count {
    display: none;
  }

  .app-main {
    padding: 16px;
  }
}
</style>
