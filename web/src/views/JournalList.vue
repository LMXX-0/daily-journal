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
      <el-select v-model="selectedTag" class="toolbar__tag" placeholder="全部标签" clearable>
        <el-option v-for="tag in allTags" :key="tag" :label="tag" :value="tag" />
      </el-select>
      <div class="toolbar__actions">
        <el-button :loading="syncing" class="act-desktop" @click="manualSync">立即同步</el-button>
        <el-button class="act-desktop" @click="openTrash">
          最近删除<span v-if="trashList.length">({{ trashList.length }})</span>
        </el-button>
        <el-button class="act-desktop" @click="onExport">导出 JSON</el-button>
        <el-button class="act-desktop" @click="triggerImport">导入 JSON</el-button>
        <el-button class="act-desktop" @click="openReport">AI 周报</el-button>
        <el-dropdown class="act-mobile" trigger="click" @command="onMoreCommand">
          <el-button>更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="sync">立即同步</el-dropdown-item>
              <el-dropdown-item command="trash">
                最近删除{{ trashList.length ? `(${trashList.length})` : '' }}
              </el-dropdown-item>
              <el-dropdown-item command="export">导出 JSON</el-dropdown-item>
              <el-dropdown-item command="import">导入 JSON</el-dropdown-item>
              <el-dropdown-item command="report">AI 周报 / 月报</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button type="primary" class="act-primary" @click="$router.push('/edit')">
          写今日记录
        </el-button>
      </div>
    </div>

    <el-empty v-if="filteredRecords.length === 0" :description="emptyText" />

    <div v-else class="records">
      <el-card
        v-for="record in displayedRecords"
        :key="record.id"
        class="record-card"
        shadow="hover"
      >
        <div class="record-head">
          <div class="record-meta">
            <span class="record-date">{{ record.date }}</span>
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

    <el-pagination
      v-if="paginated"
      v-model:current-page="currentPage"
      class="pager"
      :page-size="PAGE_SIZE"
      :total="filteredRecords.length"
      layout="prev, pager, next, total"
    />

    <el-dialog v-model="importDialog.visible" title="导入记录" width="400px" align-center>
      <p class="import-text">
        将导入 <strong>{{ importDialog.count }}</strong> 条有效记录<template
          v-if="importDialog.invalid"
          >（另有 {{ importDialog.invalid }} 条无效将被跳过）</template
        >。
      </p>
      <p class="import-hint">
        「合并」保留现有记录，同 ID 取较新版本；「覆盖」清空现有记录后再导入。
      </p>
      <template #footer>
        <el-button @click="importDialog.visible = false">取消</el-button>
        <el-button @click="doImport('replace')">覆盖导入</el-button>
        <el-button type="primary" @click="doImport('merge')">合并导入</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="trashDialog.visible" title="最近删除" width="480px" align-center>
      <el-empty v-if="trashList.length === 0" description="回收站是空的" :image-size="80" />
      <div v-else class="trash-list">
        <div v-for="item in trashList" :key="item.id" class="trash-item">
          <div class="trash-meta">
            <span class="trash-date">{{ item.date }}</span>
            <span class="trash-title">{{ item.title || '（无标题）' }}</span>
          </div>
          <div class="trash-ops">
            <el-button link type="primary" @click="restore(item)">恢复</el-button>
            <el-button link type="danger" @click="purge(item)">彻底删除</el-button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button v-if="trashList.length" type="danger" plain @click="clearTrashAll">
          清空回收站
        </el-button>
        <el-button @click="trashDialog.visible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="reportDialog.visible" title="AI 周报 / 月报" width="520px" align-center>
      <div class="report-ranges">
        <el-button
          size="small"
          :type="reportDialog.range === 'week' ? 'primary' : 'default'"
          :disabled="reportDialog.loading"
          @click="generateReportFor('week')"
        >
          本周
        </el-button>
        <el-button
          size="small"
          :type="reportDialog.range === 'month' ? 'primary' : 'default'"
          :disabled="reportDialog.loading"
          @click="generateReportFor('month')"
        >
          本月
        </el-button>
      </div>
      <p v-if="reportDialog.loading" class="report-meta">生成中…</p>
      <p v-else-if="reportDialog.count" class="report-meta">
        共 {{ reportDialog.count }} 篇记录<span v-if="reportDialog.degraded"> · 规则摘要</span>
      </p>
      <pre class="report-text">{{ reportDialog.text }}</pre>
      <template #footer>
        <el-button @click="reportDialog.visible = false">关闭</el-button>
        <el-button
          type="primary"
          :disabled="!reportDialog.text || reportDialog.loading"
          @click="saveReport"
        >
          保存到今日记录
        </el-button>
      </template>
    </el-dialog>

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
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import {
  clearTrash,
  exportJson,
  importJson,
  listRecords,
  listTrash,
  previewImport,
  purgeRecord,
  removeAndSync,
  restoreAndSync,
  upsertAndSync,
} from '../store/journal'
import { runSync, syncState } from '../store/sync'
import { appSettings } from '../store/settings'
import { generateReport } from '../store/server'
import { formatDate } from '../utils/date'
import { stripMarkdown } from '../utils/markdown-text'

const PAGE_SIZE = 20
const PAGINATE_THRESHOLD = 200

const router = useRouter()
const keyword = ref('')
const searchTerm = ref('')
const selectedTag = ref('')
const currentPage = ref(1)
const records = ref([])
const fileInput = ref(null)
const syncing = ref(false)
const importDialog = reactive({ visible: false, count: 0, invalid: 0, text: '' })
const trashList = ref([])
const trashDialog = reactive({ visible: false })
const reportDialog = reactive({
  visible: false,
  range: 'week',
  loading: false,
  text: '',
  count: 0,
  degraded: false,
})

// 搜索防抖：输入 300ms 后才真正过滤
let searchTimer = null
watch(keyword, (val) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    searchTerm.value = val
    currentPage.value = 1
  }, 300)
})
onUnmounted(() => clearTimeout(searchTimer))

watch(selectedTag, () => {
  currentPage.value = 1
})

onMounted(load)

// 同步完成后自动刷新列表（App 启动同步 / 手动同步 / 导入后同步都会触发）
watch(
  () => syncState.version,
  () => load()
)

function load() {
  records.value = listRecords()
  trashList.value = listTrash()
  currentPage.value = 1
}

const allTags = computed(() => {
  const set = new Set()
  for (const record of records.value) {
    for (const tag of record.tags || []) set.add(tag)
  }
  return [...set].sort()
})

const filteredRecords = computed(() => {
  let list = records.value
  if (selectedTag.value) {
    list = list.filter((record) => (record.tags || []).includes(selectedTag.value))
  }
  const k = searchTerm.value.trim().toLowerCase()
  if (!k) return list
  return list.filter(
    (record) =>
      String(record.title || '')
        .toLowerCase()
        .includes(k) ||
      String(record.content || '')
        .toLowerCase()
        .includes(k)
  )
})

const paginated = computed(() => filteredRecords.value.length > PAGINATE_THRESHOLD)

const displayedRecords = computed(() => {
  if (!paginated.value) return filteredRecords.value
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filteredRecords.value.slice(start, start + PAGE_SIZE)
})

const emptyText = computed(() =>
  searchTerm.value.trim() ? '没有匹配的记录' : '还没有记录，从写下今天开始吧'
)

function preview(text) {
  const t = appSettings.markdown
    ? stripMarkdown(text)
    : String(text || '')
        .replace(/\s+/g, ' ')
        .trim()
  return t.length > 140 ? `${t.slice(0, 140)}…` : t || '（无正文）'
}

function edit(id) {
  router.push(`/edit/${id}`)
}

async function remove(record) {
  try {
    await ElMessageBox.confirm(
      `确定删除 ${record.date} 的记录吗？可在「最近删除」中恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch (err) {
    return
  }
  const result = await removeAndSync(record.id)
  load()
  if (!result.saved) {
    ElMessage.error(result.error?.message || '删除失败')
    return
  }
  ElMessage.success(
    result.synced ? '已移入「最近删除」' : '已移入「最近删除」（服务器不可用，稍后自动同步）'
  )
}

function openTrash() {
  trashList.value = listTrash()
  trashDialog.visible = true
}

async function restore(item) {
  const result = await restoreAndSync(item.id)
  if (!result.saved) {
    ElMessage.error(result.error?.message || '恢复失败')
    return
  }
  load()
  ElMessage.success(result.synced ? '已恢复' : '已恢复（服务器不可用，稍后自动同步）')
}

function purge(item) {
  purgeRecord(item.id)
  load()
  ElMessage.success('已彻底删除')
}

function clearTrashAll() {
  clearTrash()
  load()
  ElMessage.success('回收站已清空')
}

function onMoreCommand(command) {
  if (command === 'sync') manualSync()
  else if (command === 'trash') openTrash()
  else if (command === 'export') onExport()
  else if (command === 'import') triggerImport()
  else if (command === 'report') openReport()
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

function dateOffset(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return formatDate(d)
}

function openReport() {
  reportDialog.visible = true
  generateReportFor('week')
}

async function generateReportFor(range) {
  reportDialog.range = range
  reportDialog.loading = true
  reportDialog.text = ''
  reportDialog.count = 0
  reportDialog.degraded = false
  try {
    const today = formatDate(new Date())
    const from =
      range === 'week'
        ? dateOffset(-6)
        : formatDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
    const label = range === 'week' ? '本周' : '本月'
    const result = await generateReport(from, today, label)
    reportDialog.count = Number(result.count) || 0
    reportDialog.degraded = Boolean(result.degraded)
    reportDialog.text = result.report || '这段时间还没有记录。'
  } catch (err) {
    reportDialog.text = `生成失败：${err.message}`
  } finally {
    reportDialog.loading = false
  }
}

async function saveReport() {
  if (!reportDialog.text) return
  const today = formatDate(new Date())
  const existing = listRecords().find((record) => record.date === today)
  const heading = reportDialog.range === 'week' ? '本周小结（AI）' : '本月小结（AI）'
  const content = existing
    ? `${String(existing.content || '').trimEnd()}\n\n## ${heading}\n\n${reportDialog.text}\n`
    : `## ${heading}\n\n${reportDialog.text}\n`
  const result = await upsertAndSync({
    id: existing?.id,
    date: today,
    title: existing?.title || heading,
    content,
    tags: existing?.tags && existing.tags.length ? existing.tags : ['AI'],
  })
  if (!result.saved) {
    ElMessage.error(result.error?.message || '保存失败')
    return
  }
  load()
  reportDialog.visible = false
  ElMessage.success(result.synced ? '已保存到今日记录' : '已保存到本地（服务器不可用）')
}

function dateStamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function onExport() {
  if (records.value.length === 0) {
    ElMessage.warning('暂无记录可导出')
    return
  }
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
  reader.onload = () => {
    try {
      const text = String(reader.result)
      const preview = previewImport(text)
      importDialog.text = text
      importDialog.count = preview.count
      importDialog.invalid = preview.invalid
      importDialog.visible = true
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

async function doImport(mode) {
  importDialog.visible = false
  try {
    const result = importJson(importDialog.text, { mode })
    load()
    let message = `导入成功：有效 ${result.imported} 条`
    if (importDialog.invalid) message += `，跳过 ${importDialog.invalid} 条无效`
    message += `，当前共 ${result.total} 条`
    try {
      await runSync()
      message += '（已同步到服务器）'
    } catch (err) {
      message += '（服务器不可用，已存本地，稍后自动同步）'
    }
    ElMessage.success(message)
  } catch (err) {
    ElMessage.error(`导入失败：${err.message}`)
  }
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

.toolbar__tag {
  width: 140px;
}

.toolbar__actions {
  display: flex;
  gap: 10px;
  margin-left: auto;
  flex-wrap: wrap;
}

.act-mobile {
  display: none;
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

.pager {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.import-text {
  margin: 0 0 8px;
  line-height: 1.6;
}

.import-hint {
  margin: 0;
  color: var(--page-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.trash-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow-y: auto;
}

.trash-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border: 1px solid var(--page-border);
  border-radius: 8px;
}

.trash-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.trash-date {
  font-weight: 600;
  flex-shrink: 0;
}

.trash-title {
  color: var(--page-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trash-ops {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.report-ranges {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.report-meta {
  margin: 0 0 8px;
  color: var(--page-text-secondary);
  font-size: 13px;
}

.report-text {
  margin: 0;
  max-height: 320px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.7;
  font-family: inherit;
  background: var(--page-hover);
  border-radius: 8px;
  padding: 12px;
}

@media (max-width: 560px) {
  .toolbar {
    gap: 8px;
    margin-bottom: 16px;
  }

  .toolbar__search {
    min-width: 0;
    max-width: none;
    flex: 1 1 60%;
  }

  .toolbar__tag {
    width: 108px;
    flex: 0 0 auto;
  }

  .toolbar__actions {
    margin-left: 0;
    width: 100%;
    flex-wrap: nowrap;
    gap: 8px;
  }

  .act-desktop {
    display: none;
  }

  .act-mobile {
    display: inline-flex;
    flex: 1 1 auto;
  }

  .act-mobile .el-button {
    width: 100%;
  }

  .act-primary {
    flex: 2 1 auto;
  }
}
</style>
