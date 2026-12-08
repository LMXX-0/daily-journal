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
        <h2 class="today-title">{{ record.title || '（无标题）' }}</h2>
        <div v-if="record.tags.length" class="today-tags">
          <el-tag v-for="tag in record.tags" :key="tag" size="small" effect="plain">{{
            tag
          }}</el-tag>
        </div>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div v-if="appSettings.markdown" class="today-content" v-html="renderedContent" />
        <p v-else class="today-content">{{ record.content }}</p>
      </template>

      <el-empty v-else description="今天还没有记录，写点什么吧">
        <el-button type="primary" @click="writeToday">写今日记录</el-button>
      </el-empty>

      <div class="today-footer">
        <el-button link type="primary" @click="$router.push('/all')">查看全部记录</el-button>
        <el-button link type="primary" @click="$router.push('/calendar')">去日历</el-button>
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
  margin-bottom: 16px;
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
  margin: 0 0 8px;
  font-size: 20px;
}

.today-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.today-content {
  margin: 0;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

.today-content :deep(img) {
  max-width: 100%;
  border-radius: 8px;
}

.today-footer {
  margin-top: 18px;
  padding-top: 12px;
  border-top: 1px solid var(--page-border);
  display: flex;
  gap: 8px;
}
</style>
