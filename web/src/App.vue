<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="app-header__inner">
        <div class="brand" @click="$router.push('/')">
          <span class="brand__logo">📔</span>
          <span class="brand__name">每日记录</span>
          <span class="brand__sub">Daily Journal</span>
        </div>
      </div>
    </header>
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
</script>

<style scoped>
.app-shell {
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: #fff;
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
}

.brand__sub {
  font-size: 12px;
  color: var(--page-text-secondary);
  margin-top: 4px;
}

.app-main {
  flex: 1;
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  padding: 24px;
}
</style>
