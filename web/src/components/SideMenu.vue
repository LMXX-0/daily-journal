<template>
  <div class="side-menu">
    <div class="side-brand" @click="go('/day')">
      <span class="side-brand__logo">📔</span>
      <div class="side-brand__text">
        <div class="side-brand__name">每日记录</div>
        <div class="side-brand__sub">Daily Journal</div>
      </div>
    </div>

    <el-menu class="side-menu__nav" :default-active="active" router @select="onSelect">
      <el-menu-item-group v-for="group in menuGroups" :key="group.title" :title="group.title">
        <el-menu-item
          v-for="item in group.items"
          :key="item.path"
          :index="item.path"
          :class="{ 'side-menu__item--danger': item.danger }"
        >
          <el-icon class="side-menu__icon"><component :is="item.icon" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>
      </el-menu-item-group>
    </el-menu>

    <div class="side-menu__footer">v{{ version }}</div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { menuGroups } from '../menu'

defineProps({
  active: { type: String, default: '' },
})

const emit = defineEmits(['navigate'])
const router = useRouter()
const version = __APP_VERSION__

function go(path) {
  router.push(path)
  emit('navigate')
}

function onSelect() {
  emit('navigate')
}
</script>

<style scoped>
.side-menu {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px 10px 12px;
}

.side-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 10px 16px;
  cursor: pointer;
  user-select: none;
}

.side-brand__logo {
  font-size: 24px;
}

.side-brand__name {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.side-brand__sub {
  font-size: 11px;
  color: var(--page-text-secondary);
  margin-top: 2px;
  white-space: nowrap;
}

.side-menu__nav {
  flex: 1;
  overflow-y: auto;
  border-right: none;
  background: transparent;
}

.side-menu__icon {
  margin-right: 8px;
}

.side-menu__footer {
  padding: 8px 14px 0;
  font-size: 12px;
  color: var(--page-text-secondary);
}

.side-menu :deep(.el-menu-item-group__title) {
  padding: 10px 14px 4px;
  font-size: 12px;
  color: var(--page-text-secondary);
}

.side-menu :deep(.el-menu-item) {
  height: 40px;
  line-height: 40px;
  border-radius: 8px;
  margin: 1px 6px;
  font-size: 14px;
}

.side-menu :deep(.el-menu-item.is-active) {
  font-weight: 600;
}

.side-menu :deep(.el-menu-item.is-active.side-menu__item--danger),
.side-menu :deep(.el-menu-item.is-active.side-menu__item--danger .el-icon) {
  color: var(--el-color-danger);
}

.side-menu :deep(.el-menu-item.side-menu__item--danger:not(.is-active):hover) {
  color: var(--el-color-danger);
}
</style>
