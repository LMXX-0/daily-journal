<template>
  <div class="day-page">
    <el-card class="day-card" shadow="never">
      <div class="day-head">
        <div class="day-nav">
          <el-button circle aria-label="前一天" @click="shift(-1)">‹</el-button>
          <el-date-picker
            v-model="dateModel"
            type="date"
            value-format="YYYY-MM-DD"
            :clearable="false"
            size="default"
            class="day-picker"
          />
          <el-button circle aria-label="后一天" @click="shift(1)">›</el-button>
          <el-button v-if="!isToday" size="small" class="day-today" @click="goToday"
            >今天</el-button
          >
        </div>
        <div class="day-actions">
          <el-button v-if="record" @click="editRecord">编辑</el-button>
          <el-button v-else type="primary" @click="writeRecord">写这天的记录</el-button>
        </div>
      </div>

      <div class="day-sub">
        {{ dateLabel }}
        <span v-if="!record">· 这天还没有记录</span>
      </div>

      <template v-if="record">
        <h2 v-if="record.title" class="day-title">{{ record.title }}</h2>
        <div v-if="record.tags.length" class="day-tags">
          <el-tag v-for="tag in record.tags" :key="tag" size="small" effect="plain">{{
            tag
          }}</el-tag>
        </div>
        <!-- eslint-disable vue/no-v-html -->
        <div v-if="appSettings.markdown" class="day-content day-content--md" v-html="rendered" />
        <!-- eslint-enable vue/no-v-html -->
        <p v-else class="day-content">{{ record.content }}</p>
      </template>

      <el-empty v-else description="这天还没有记录，写点什么吧">
        <el-button type="primary" @click="writeRecord">写这天的记录</el-button>
      </el-empty>

      <div class="day-footer">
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
import { useRoute, useRouter } from 'vue-router'
import { getRecordByDate } from '../store/journal'
import { syncState } from '../store/sync'
import { appSettings } from '../store/settings'
import { renderMarkdown } from '../utils/markdown'
import { formatDate, todayString } from '../utils/date'

const route = useRoute()
const router = useRouter()

const today = todayString()
const record = ref(null)
const dateModel = ref(today)

const isToday = computed(() => dateModel.value === today)

const dateLabel = computed(() => {
  const [y, m, d] = dateModel.value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  return `${y} 年 ${m} 月 ${d} 日 · 周${weekdays[date.getDay()]}`
})

const rendered = computed(() => (record.value ? renderMarkdown(record.value.content) : ''))

function load() {
  const param = typeof route.params.date === 'string' ? route.params.date : ''
  dateModel.value = /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : today
  record.value = getRecordByDate(dateModel.value) || null
}

function setDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  if (route.params.date === value) return
  router.replace(`/day/${value}`)
}

function shift(days) {
  const [y, m, d] = dateModel.value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + days)
  setDate(formatDate(date))
}

function goToday() {
  setDate(today)
}

function editRecord() {
  if (record.value) router.push(`/edit/${record.value.id}`)
}

function writeRecord() {
  router.push({ path: '/edit', query: { date: dateModel.value } })
}

watch(dateModel, (value) => setDate(value))
onMounted(load)
watch(() => route.params.date, load)
watch(() => syncState.version, load)
</script>

<style scoped>
.day-card {
  border-radius: 12px;
}

.day-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.day-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.day-picker {
  width: 150px;
}

.day-actions {
  display: flex;
  gap: 10px;
}

.day-sub {
  margin: 0 0 14px;
  font-size: 13px;
  color: var(--page-text-secondary);
}

.day-title {
  margin: 0 0 6px;
  font-size: 20px;
  line-height: 1.4;
}

.day-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

/* 纯文本：保留换行 */
.day-content {
  margin: 0;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Markdown 阅读排版 */
.day-content--md {
  white-space: normal;
  line-height: 1.7;
}

.day-content--md :deep(h1),
.day-content--md :deep(h2),
.day-content--md :deep(h3),
.day-content--md :deep(h4) {
  margin: 12px 0 5px;
  line-height: 1.35;
}

.day-content--md :deep(h1:first-child),
.day-content--md :deep(h2:first-child),
.day-content--md :deep(h3:first-child),
.day-content--md :deep(h4:first-child) {
  margin-top: 0;
}

.day-content--md :deep(h1) {
  font-size: 20px;
}

.day-content--md :deep(h2) {
  font-size: 17px;
}

.day-content--md :deep(h3) {
  font-size: 15px;
}

.day-content--md :deep(p) {
  margin: 0 0 7px;
}

.day-content--md :deep(ul),
.day-content--md :deep(ol) {
  margin: 3px 0 7px;
  padding-left: 21px;
}

.day-content--md :deep(li) {
  margin: 1px 0;
}

.day-content--md :deep(blockquote) {
  margin: 7px 0;
  padding-left: 11px;
  border-left: 3px solid var(--page-border);
  color: var(--page-text-secondary);
}

.day-content--md :deep(pre) {
  margin: 7px 0;
  padding: 9px 11px;
  border-radius: 6px;
  background: var(--page-hover);
  overflow-x: auto;
}

.day-content--md :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--page-hover);
  font-size: 0.92em;
}

.day-content--md :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 8px 0;
  border-radius: 8px;
}

.day-footer {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--page-border);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

@media (max-width: 560px) {
  .day-head {
    flex-direction: column;
    align-items: stretch;
  }

  .day-nav {
    justify-content: space-between;
  }

  .day-picker {
    flex: 1;
    width: auto;
  }

  .day-actions .el-button {
    flex: 1;
    margin-left: 0;
  }

  .day-title {
    font-size: 18px;
  }
}
</style>
