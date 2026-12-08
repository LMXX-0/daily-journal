<template>
  <el-config-provider :locale="zhCn">
    <div class="app-shell">
      <aside class="app-sidebar">
        <SideMenu :active="activeMenu" />
      </aside>

      <el-drawer
        v-model="mobileMenuOpen"
        class="menu-drawer"
        direction="ltr"
        size="248px"
        :with-header="false"
      >
        <SideMenu :active="activeMenu" @navigate="mobileMenuOpen = false" />
      </el-drawer>

      <div class="app-main">
        <header class="app-header">
          <el-button
            class="app-header__burger"
            text
            :icon="MenuIcon"
            aria-label="打开菜单"
            @click="mobileMenuOpen = true"
          />
          <el-breadcrumb class="app-breadcrumb" :separator-icon="ArrowRight">
            <el-breadcrumb-item :to="{ path: '/day' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-for="crumb in breadcrumbs" :key="crumb">
              {{ crumb }}
            </el-breadcrumb-item>
          </el-breadcrumb>

          <div class="app-header__spacer" />

          <span class="sync-status" :class="syncState.status" :title="syncTip" @click="resync">
            {{ syncText }}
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
          <el-button class="app-write-btn" type="primary" @click="$router.push('/edit')">
            写记录
          </el-button>
        </header>

        <main class="app-content">
          <router-view />
        </main>
      </div>
    </div>
  </el-config-provider>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { ArrowRight, Menu as MenuIcon } from '@element-plus/icons-vue'
import SideMenu from './components/SideMenu.vue'
import { runSync, syncState } from './store/sync'
import { initTheme, isDark, toggleTheme } from './store/theme'
import { initSettings } from './store/settings'

initTheme()
initSettings()

const route = useRoute()
const mobileMenuOpen = ref(false)

// 侧栏高亮：最近删除是 /all?trash=1，需要按完整路径匹配
const activeMenu = computed(() => (route.query.trash === '1' ? route.fullPath : route.path))

// 面包屑由路由 meta 生成，避免与 menu.js 两处维护
const breadcrumbs = computed(() => {
  if (route.query.trash === '1') return ['记录', '最近删除']
  const crumbs = []
  for (const record of route.matched) {
    if (record.meta?.group) crumbs.push(record.meta.group)
    if (record.meta?.title) crumbs.push(record.meta.title)
  }
  return crumbs
})

const syncText = computed(() => {
  if (syncState.status === 'synced') return `已同步 · ${syncState.total} 条`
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
}

/* ---------- 侧栏 ---------- */

.app-sidebar {
  width: 216px;
  flex-shrink: 0;
  background: var(--page-surface);
  border-right: 1px solid var(--page-border);
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}

/* ---------- 主区域 ---------- */

.app-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.app-header {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 24px;
  background: var(--page-surface);
  border-bottom: 1px solid var(--page-border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.app-header__burger {
  display: none;
  font-size: 18px;
}

.app-header__spacer {
  flex: 1;
}

.app-breadcrumb {
  font-size: 14px;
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

.theme-toggle {
  font-size: 15px;
}

.app-content {
  flex: 1;
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px 28px 40px;
}

/* ---------- 响应式 ---------- */

@media (max-width: 960px) {
  .app-sidebar {
    display: none;
  }

  .app-header__burger {
    display: inline-flex;
  }
}

@media (max-width: 560px) {
  .app-header {
    padding: 0 12px;
    gap: 8px;
  }

  .app-breadcrumb {
    display: none;
  }

  .sync-status {
    font-size: 12px;
    padding: 3px 8px;
  }

  /* 同步正常时隐藏徽标，保持顶栏干净；离线/同步中才显示 */
  .sync-status.synced {
    display: none;
  }

  .app-content {
    padding: 16px 14px 32px;
  }
}
</style>
