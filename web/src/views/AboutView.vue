<template>
  <div class="about-view">
    <h2 class="page-title">关于</h2>

    <el-card class="about-card">
      <div class="about-brand">
        <span class="about-brand__logo">📔</span>
        <div>
          <div class="about-brand__name">每日记录 · Daily Journal</div>
          <div class="about-brand__version">v{{ version }}</div>
        </div>
      </div>
      <p class="about-desc">
        一个支持 Markdown
        的每日记录应用：一天一篇，按日期与日历管理；数据先写本地缓存、再同步到服务端，
        服务器不可用时自动降级为离线模式，恢复后增量合并。AI 能力（摘要、标签、周报/月报）走 OpenAI
        兼容接口，未配置模型时自动规则降级。
      </p>
    </el-card>

    <el-card class="about-card">
      <template #header>技术栈</template>
      <div class="stack-grid">
        <div v-for="item in stack" :key="item.name" class="stack-item">
          <span class="stack-item__name">{{ item.name }}</span>
          <span class="stack-item__desc">{{ item.desc }}</span>
        </div>
      </div>
    </el-card>

    <el-card class="about-card">
      <template #header>主要功能</template>
      <ul class="feature-list">
        <li v-for="feature in features" :key="feature">{{ feature }}</li>
      </ul>
    </el-card>

    <el-card class="about-card">
      <template #header>相关链接</template>
      <div class="link-list">
        <a
          class="link-item"
          href="https://github.com/LMXX-0/daily-journal"
          target="_blank"
          rel="noopener"
        >
          GitHub 仓库
        </a>
      </div>
    </el-card>
  </div>
</template>

<script setup>
const version = __APP_VERSION__

const stack = [
  { name: 'Vue 3 + Vite', desc: '前端框架与构建工具，路由按页懒加载' },
  { name: 'Element Plus', desc: '组件库，配合 unplugin 按需引入' },
  { name: 'Node.js + Express', desc: '服务端 API 与静态资源托管' },
  { name: 'MySQL', desc: '记录与配置持久化，Docker Compose 一键部署' },
  { name: 'PWA', desc: '可安装到桌面/主屏幕，离线可用' },
]

const features = [
  '一天一篇的记录，支持 Markdown 编辑与预览',
  '全部记录列表：搜索、标签筛选、分页、批量删除、最近删除',
  '日历视图：按月查看打卡情况',
  'AI 摘要、标签建议、周报/月报，未配置模型时规则降级',
  '本地优先 + 服务端同步，离线可用，自动合并',
  'JSON 导入导出、每日自动备份、深浅色主题、移动端适配',
]
</script>

<style scoped>
.page-title {
  margin: 0 0 16px;
  font-size: 20px;
}

.about-card {
  margin-bottom: 16px;
  border-radius: 12px;
}

.about-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}

.about-brand__logo {
  font-size: 34px;
}

.about-brand__name {
  font-size: 17px;
  font-weight: 700;
}

.about-brand__version {
  margin-top: 2px;
  font-size: 12px;
  color: var(--page-text-secondary);
}

.about-desc {
  margin: 0;
  line-height: 1.7;
  color: var(--page-text);
  font-size: 14px;
}

.stack-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
}

.stack-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stack-item__name {
  font-weight: 600;
  font-size: 14px;
}

.stack-item__desc {
  font-size: 12px;
  color: var(--page-text-secondary);
}

.feature-list {
  margin: 0;
  padding-left: 18px;
  line-height: 2;
  font-size: 14px;
}

.link-list {
  display: flex;
  gap: 16px;
}

.link-item {
  color: var(--theme-accent);
  text-decoration: none;
  font-size: 14px;
}

.link-item:hover {
  text-decoration: underline;
}
</style>
