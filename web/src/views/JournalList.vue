<template>
  <div class="journal-list">
    <div class="toolbar">
      <el-input
        v-model="keyword"
        class="toolbar__search"
        placeholder="搜索标题或正文…"
        clearable
        :prefix-icon="Search"
      />
      <div class="toolbar__actions">
        <el-button :loading="syncing" @click="manualSync">立即同步</el-button>
        <el-button @click="onExport">导出 JSON</el-button>
        <el-button @click="triggerImport">导入 JSON</el-button>
        <el-button type="primary" @click="$router.push('/edit')">写今日记录</el-button>
      </div>
    </div>

    <el-empty v-if="filteredRecords.length === 0" :description="emptyText" />

    <div v-else class="records">
      <el-card v-for="record in filteredRecords" :key="record.id" class="record-card" shadow="hover">
        <div class="record-head">
          <div class="record-meta">
            <span class="record-date">{{ record.date }}</span>
            <span v-if="record.mood" class="record-mood">{{ moodText(record.mood) }}</span>
            <el-tag
              v-for="tag in record.tags"
              :key="tag"
              size="small"
              effect="plain"
              class="record-tag"
            >
              {{ tag }}
            </el-tag>
          </div>
          <div class="record-ops">
            <el-button link type="primary" @click="edit(record.id)">编辑</el-button>
            <el-button link type="danger" @click="remove(record)">删除</el-button>
          </div>
        </div>
        <h3 v-if="record.title" class="record-title">{{ record.title }}</h3>
        <p class="record-preview">{{ preview(record.content) }}</p>
      </el-card>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept=".json,application/json"
      class="hidden-input"
      @change="onImportFile"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { exportJson, importJson, listRecords, removeAndSync } from '../store/journal'
import { runSync, syncState } from '../store/sync'

const MOODS = {
  happy: '😊 开心',
  neutral: '😐 平常',
  sad: '😔 低落'
}

const router = useRouter()
const keyword = ref('')
const records = ref([])
const fileInput = ref(null)
const syncing = ref(false)

onMounted(load)

// 同步完成后自动刷新列表（App 启动同步 / 手动同步 / 导入后同步都会触发）
watch(() => syncState.version, () => load())

function load() {
  records.value = listRecords()
}

const filteredRecords = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return records.value
  return records.value.filter(
    (record) =>
      String(record.title || '').toLowerCase().includes(k) ||
      String(record.content || '').toLowerCase().includes(k)
  )
})

const emptyText = computed(() =>
  keyword.value.trim() ? '没有匹配的记录' : '还没有记录，从写下今天开始吧'
)

function moodText(mood) {
  return MOODS[mood] || mood
}

function preview(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  return t.length > 140 ? `${t.slice(0, 140)}…` : t || '（无正文）'
}

function edit(id) {
  router.push(`/edit/${id}`)
}

async function remove(record) {
  try {
    await ElMessageBox.confirm(
      `确定删除 ${record.date} 的记录吗？删除后不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch (err) {
    return
  }
  const { synced } = await removeAndSync(record.id)
  load()
  ElMessage.success(synced ? '已删除' : '已删除（服务器不可用，已记入待同步，稍后自动生效）')
}

async function manualSync() {
  syncing.value = true
  try {
    const result = await runSync()
    ElMessage.success(`已同步，共 ${result.total} 条`)
  } catch (err) {
    ElMessage.warning('同步失败，将使用本地缓存')
  } finally {
    syncing.value = false
  }
}

function dateStamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function onExport() {
  const blob = new Blob([exportJson()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `daily-journal-${dateStamp()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  ElMessage.success('已导出 JSON')
}

function triggerImport() {
  fileInput.value?.click()
}

function onImportFile(event) {
  const input = event.target
  const file = input.files && input.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = async () => {
    try {
      const result = importJson(String(reader.result))
      load()
      let message = `导入成功：有效 ${result.imported} 条，当前共 ${result.total} 条`
      try {
        await runSync()
        message += '（已同步到服务器）'
      } catch (err) {
        message += '（服务器不可用，已存本地，稍后自动同步）'
      }
      ElMessage.success(message)
    } catch (err) {
      ElMessage.error(`导入失败：${err.message}`)
    } finally {
      input.value = ''
    }
  }
  reader.onerror = () => {
    ElMessage.error('读取文件失败')
    input.value = ''
  }
  reader.readAsText(file, 'utf-8')
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.toolbar__search {
  flex: 1;
  min-width: 200px;
  max-width: 360px;
}

.toolbar__actions {
  display: flex;
  gap: 10px;
  margin-left: auto;
  flex-wrap: wrap;
}

.records {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.record-card {
  border-radius: 12px;
}

.record-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.record-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.record-date {
  font-weight: 600;
}

.record-mood {
  font-size: 13px;
  color: #8a93a0;
}

.record-tag {
  margin: 0;
}

.record-ops {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.record-card:hover .record-ops,
.record-card:focus-within .record-ops {
  opacity: 1;
}

/* 触屏设备没有 hover，直接显示操作 */
@media (hover: none) {
  .record-ops {
    opacity: 1;
  }
}

.record-title {
  margin: 12px 0 6px;
  font-size: 16px;
}

.record-preview {
  margin: 0;
  color: #606266;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.hidden-input {
  display: none;
}
</style>
