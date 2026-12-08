<template>
  <div class="view-page">
    <el-card class="view-card" shadow="never">
      <template v-if="record">
        <div class="view-head">
          <div class="view-meta">
            <span class="view-date">{{ dateLabel }}</span>
            <el-tag v-for="tag in record.tags" :key="tag" size="small" effect="plain">{{
              tag
            }}</el-tag>
          </div>
          <div class="view-actions">
            <el-button @click="$router.push('/all')">全部记录</el-button>
            <el-button type="primary" @click="editRecord">编辑</el-button>
          </div>
        </div>

        <h1 v-if="record.title" class="view-title">{{ record.title }}</h1>

        <!-- eslint-disable vue/no-v-html -->
        <div v-if="appSettings.markdown" class="view-content view-content--md" v-html="rendered" />
        <!-- eslint-enable vue/no-v-html -->
        <p v-else class="view-content">{{ record.content }}</p>

        <div v-if="record.comment" class="view-comment">
          <div class="view-comment__label">AI 评论</div>
          <!-- eslint-disable vue/no-v-html -->
          <div
            v-if="appSettings.markdown"
            class="view-comment__body view-comment__body--md"
            v-html="renderedComment"
          />
          <!-- eslint-enable vue/no-v-html -->
          <p v-else class="view-comment__body">{{ record.comment }}</p>
        </div>

        <div class="view-nav">
          <el-button :disabled="!prevRecord" @click="go(prevRecord)">
            ‹ {{ prevRecord ? prevRecord.date : '已是最早' }}
          </el-button>
          <el-button :disabled="!nextRecord" @click="go(nextRecord)">
            {{ nextRecord ? nextRecord.date : '已是最新' }} ›
          </el-button>
        </div>
      </template>

      <el-empty v-else description="记录不存在或已被删除">
        <el-button type="primary" @click="$router.push('/all')">返回全部记录</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getRecord, listRecords } from '../store/journal'
import { syncState } from '../store/sync'
import { appSettings, getDisabledMdTags } from '../store/settings'
import { renderMarkdown } from '../utils/markdown'

const route = useRoute()
const router = useRouter()

const record = ref(null)
const records = ref([])

const mdDisabled = computed(() => getDisabledMdTags())
const rendered = computed(() =>
  record.value ? renderMarkdown(record.value.content, { disabled: mdDisabled.value }) : ''
)
const renderedComment = computed(() =>
  record.value && record.value.comment
    ? renderMarkdown(record.value.comment, { disabled: mdDisabled.value })
    : ''
)

const dateLabel = computed(() => {
  if (!record.value) return ''
  const [y, m, d] = record.value.date.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  return `${y} 年 ${m} 月 ${d} 日 · 周${weekdays[date.getDay()]}`
})

// 列表按日期倒序：index + 1 是更早的一条，index - 1 是更晚的一条
const index = computed(() => records.value.findIndex((item) => item.id === record.value?.id))
const prevRecord = computed(() =>
  index.value >= 0 ? records.value[index.value + 1] || null : null
)
const nextRecord = computed(() => (index.value > 0 ? records.value[index.value - 1] || null : null))

function load() {
  records.value = listRecords()
  const id = String(route.params.id || '')
  record.value = id ? getRecord(id) || null : null
}

function go(item) {
  if (item) router.push(`/view/${item.id}`)
}

function editRecord() {
  if (record.value) router.push(`/edit/${record.value.id}`)
}

onMounted(load)
watch(() => route.params.id, load)
watch(() => syncState.version, load)
</script>

<style scoped>
.view-card {
  border-radius: 12px;
}

.view-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.view-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.view-date {
  font-weight: 600;
  font-size: 14px;
}

.view-actions {
  display: flex;
  gap: 10px;
}

.view-title {
  margin: 0 0 10px;
  font-size: 24px;
  line-height: 1.35;
}

/* 纯文本：保留换行 */
.view-content {
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Markdown 阅读排版：紧凑、图片自适应 */
.view-content--md {
  white-space: normal;
  line-height: 1.7;
}

.view-content--md :deep(h1),
.view-content--md :deep(h2),
.view-content--md :deep(h3),
.view-content--md :deep(h4) {
  margin: 14px 0 6px;
  line-height: 1.35;
}

.view-content--md :deep(h1:first-child),
.view-content--md :deep(h2:first-child),
.view-content--md :deep(h3:first-child),
.view-content--md :deep(h4:first-child) {
  margin-top: 0;
}

.view-content--md :deep(h1) {
  font-size: 18px;
}

.view-content--md :deep(h2) {
  font-size: 16px;
}

.view-content--md :deep(h3) {
  font-size: 15px;
}

.view-content--md :deep(p) {
  margin: 0 0 8px;
}

.view-content--md :deep(ul),
.view-content--md :deep(ol) {
  margin: 4px 0 8px;
  padding-left: 22px;
}

.view-content--md :deep(li) {
  margin: 2px 0;
}

.view-content--md :deep(blockquote) {
  margin: 8px 0;
  padding-left: 12px;
  border-left: 3px solid var(--page-border);
  color: var(--page-text-secondary);
}

.view-content--md :deep(pre) {
  margin: 8px 0;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--page-hover);
  overflow-x: auto;
}

.view-content--md :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--page-hover);
  font-size: 0.92em;
}

.view-content--md :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 10px 0;
  border-radius: 8px;
}

.view-content--md :deep(hr) {
  border: none;
  border-top: 1px solid var(--page-border);
  margin: 12px 0;
}

.view-comment {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--page-hover);
}

.view-comment__label {
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--page-text-secondary);
}

.view-comment__body {
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.view-comment__body--md {
  white-space: normal;
  line-height: 1.65;
}

.view-comment__body--md :deep(p) {
  margin: 0 0 6px;
}

.view-comment__body--md :deep(p:last-child) {
  margin-bottom: 0;
}

.view-nav {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 18px;
  padding-top: 12px;
  border-top: 1px solid var(--page-border);
}

@media (max-width: 560px) {
  .view-head {
    flex-direction: column;
    align-items: stretch;
  }

  .view-actions {
    display: flex;
    gap: 8px;
  }

  .view-actions .el-button {
    flex: 1;
    margin-left: 0;
  }

  .view-title {
    font-size: 20px;
  }

  .view-nav .el-button {
    flex: 1;
    margin-left: 0;
  }
}
</style>
