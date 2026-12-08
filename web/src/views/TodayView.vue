<template>
  <div class="today-page">
    <el-card class="today-card" shadow="never">
      <div class="today-head">
        <div class="today-head__meta">
          <div class="today-date">{{ todayLabel }}</div>
          <div class="today-sub">{{ record ? '今天的记录' : '今天还没有记录' }}</div>
        </div>
        <div class="today-actions">
          <el-button v-if="record" @click="editRecord">编辑</el-button>
          <el-button type="primary" @click="writeToday">写今日记录</el-button>
        </div>
      </div>

      <template v-if="record">
        <h2 v-if="record.title" class="today-title">{{ record.title }}</h2>
        <div v-if="record.tags.length" class="today-tags">
          <el-tag v-for="tag in record.tags" :key="tag" size="small" effect="plain">{{
            tag
          }}</el-tag>
        </div>
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="appSettings.markdown"
          class="today-content today-content--md"
          v-html="renderedContent"
        />
        <!-- eslint-enable vue/no-v-html -->
        <p v-else class="today-content">{{ record.content }}</p>
      </template>

      <el-empty v-else description="今天还没有记录，写点什么吧">
        <el-button type="primary" @click="writeToday">写今日记录</el-button>
      </el-empty>

      <div class="today-footer">
        <el-button link type="primary" @click="$router.push('/all')">查看全部记录</el-button>
        <el-button link type="primary" @click="$router.push('/calendar')">去日历</el-button>
        <el-button v-if="record" link type="primary" @click="$router.push(`/view/${record.id}`)">
          阅读页
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getRecordByDate } from '../store/journal'
import { syncState } from '../store/sync'
import { appSettings } from '../store/settings'
import { renderMarkdown } from '../utils/markdown'
import { todayString } from '../utils/date'

const router = useRouter()
const record = ref(null)

const today = todayString()
const todayLabel = computed(() => {
  const [y, m, d] = today.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  return `${y} 年 ${m} 月 ${d} 日 · 周${weekdays[date.getDay()]}`
})

const renderedContent = computed(() => (record.value ? renderMarkdown(record.value.content) : ''))

function load() {
  record.value = getRecordByDate(today) || null
}

onMounted(load)
watch(
  () => syncState.version,
  () => load()
)

function editRecord() {
  if (record.value) router.push(`/edit/${record.value.id}`)
}

function writeToday() {
  router.push({ path: '/edit', query: { date: today } })
}
</script>

<style scoped>
.today-card {
  border-radius: 12px;
}

.today-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.today-date {
  font-size: 18px;
  font-weight: 600;
}

.today-sub {
  margin-top: 2px;
  font-size: 13px;
  color: var(--page-text-secondary);
}

.today-actions {
  display: flex;
  gap: 10px;
}

.today-title {
  margin: 0 0 6px;
  font-size: 19px;
  line-height: 1.4;
}

.today-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

/* 纯文本：保留换行 */
.today-content {
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Markdown 渲染：紧凑排版，不再保留源码空行 */
.today-content--md {
  white-space: normal;
  line-height: 1.65;
}

.today-content--md :deep(h1),
.today-content--md :deep(h2),
.today-content--md :deep(h3),
.today-content--md :deep(h4) {
  margin: 10px 0 4px;
  line-height: 1.35;
}

.today-content--md :deep(h1:first-child),
.today-content--md :deep(h2:first-child),
.today-content--md :deep(h3:first-child),
.today-content--md :deep(h4:first-child) {
  margin-top: 0;
}

.today-content--md :deep(h1) {
  font-size: 19px;
}

.today-content--md :deep(h2) {
  font-size: 16px;
}

.today-content--md :deep(h3) {
  font-size: 15px;
}

.today-content--md :deep(p) {
  margin: 0 0 6px;
}

.today-content--md :deep(ul),
.today-content--md :deep(ol) {
  margin: 2px 0 6px;
  padding-left: 20px;
}

.today-content--md :deep(li) {
  margin: 1px 0;
}

.today-content--md :deep(blockquote) {
  margin: 6px 0;
  padding-left: 10px;
  border-left: 3px solid var(--page-border);
  color: var(--page-text-secondary);
}

.today-content--md :deep(pre) {
  margin: 6px 0;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--page-hover);
  overflow-x: auto;
}

.today-content--md :deep(code) {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--page-hover);
  font-size: 0.92em;
}

.today-content--md :deep(img) {
  max-width: 100%;
  border-radius: 6px;
  margin: 4px 0;
}

.today-footer {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--page-border);
  display: flex;
  gap: 8px;
}
</style>
