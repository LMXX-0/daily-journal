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
        <el-button class="act-desktop" @click="toggleSelectMode">
          {{ selectMode ? '退出选择' : '选择' }}
        </el-button>
        <el-dropdown class="act-mobile" trigger="click" @command="onMoreCommand">
          <el-button>更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="sync">立即同步</el-dropdown-item>
              <el-dropdown-item command="trash">
                最近删除{{ trashList.length ? `(${trashList.length})` : '' }}
              </el-dropdown-item>
              <el-dropdown-item command="select">选择记录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button type="primary" class="act-primary" @click="$router.push('/edit')">
          写今日记录
        </el-button>
      </div>
    </div>

    <div v-if="selectMode" class="select-bar">
      <span
        >已选 <strong>{{ selectedIds.length }}</strong> 条</span
      >
      <el-button size="small" @click="selectAllPage">全选本页</el-button>
      <el-button size="small" @click="clearSelection">清空选择</el-button>
      <el-button
        size="small"
        type="danger"
        :disabled="selectedIds.length === 0"
        :loading="batchDeleting"
        @click="batchDelete"
      >
        删除所选
      </el-button>
      <el-button size="small" @click="toggleSelectMode">退出选择</el-button>
    </div>

    <el-empty v-if="filteredRecords.length === 0" :description="emptyText" />

    <div v-else class="records">
      <el-card
        v-for="record in displayedRecords"
        :key="record.id"
        class="record-card"
        :class="{ 'is-selected': isSelected(record.id) }"
        shadow="hover"
        title="点击查看全文"
        @click="onCardClick(record)"
      >
        <div class="record-head">
          <div class="record-meta">
            <el-checkbox
              v-if="selectMode"
              :model-value="isSelected(record.id)"
              class="record-select"
              @click.stop
              @change="toggleSelect(record.id)"
            />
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
          <div v-if="!selectMode" class="record-ops">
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

    <button
      v-show="showBackTop"
      class="back-top"
      type="button"
      title="回到顶部"
      @click="scrollToTop"
    >
      ↑
    </button>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import {
  clearTrash,
  listRecords,
  listTrash,
  purgeRecord,
  removeAndSync,
  removeManyAndSync,
  restoreAndSync,
} from '../store/journal'
import { dataVersion } from '../store/backup'
import { runSync, syncState } from '../store/sync'
import { appSettings } from '../store/settings'
import { stripMarkdown } from '../utils/markdown-text'

const PAGE_SIZE = 20
const PAGINATE_THRESHOLD = 20

const router = useRouter()
const route = useRoute()
const keyword = ref('')
const searchTerm = ref('')
const selectedTag = ref('')
const currentPage = ref(1)
const records = ref([])
const syncing = ref(false)
const selectMode = ref(false)
const selectedIds = ref([])
const batchDeleting = ref(false)
const trashList = ref([])
const trashDialog = reactive({ visible: false })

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

onMounted(() => {
  load()
  applyQuery()
})

// 侧栏「最近删除」「标签」通过 query 进入对应视图
watch(
  () => [route.query.tag, route.query.trash],
  () => applyQuery()
)

function applyQuery() {
  const tag = typeof route.query.tag === 'string' ? route.query.tag : ''
  if (tag) selectedTag.value = tag
  if (route.query.trash === '1') openTrash()
}

// 回到顶部：滚动超过一屏后显示悬浮按钮
const showBackTop = ref(false)
function onWindowScroll() {
  showBackTop.value = window.scrollY > 400
}
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
onMounted(() => window.addEventListener('scroll', onWindowScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onWindowScroll))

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

// ---- 多选与批量删除 ----
function isSelected(id) {
  return selectedIds.value.includes(id)
}

function toggleSelect(id) {
  const list = selectedIds.value
  const index = list.indexOf(id)
  if (index >= 0) list.splice(index, 1)
  else list.push(id)
}

function toggleSelectMode() {
  selectMode.value = !selectMode.value
  if (!selectMode.value) selectedIds.value = []
}

function selectAllPage() {
  selectedIds.value = displayedRecords.value.map((record) => record.id)
}

function clearSelection() {
  selectedIds.value = []
}

function onCardClick(record) {
  if (selectMode.value) toggleSelect(record.id)
  else router.push(`/view/${record.id}`)
}

async function batchDelete() {
  const ids = [...selectedIds.value]
  if (ids.length === 0) return
  try {
    await ElMessageBox.confirm(
      `确定删除选中的 ${ids.length} 条记录吗？可在「最近删除」中恢复。`,
      '批量删除',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch (err) {
    return
  }
  batchDeleting.value = true
  try {
    const result = await removeManyAndSync(ids)
    selectedIds.value = []
    load()
    ElMessage.success(
      result.synced === result.total
        ? `已删除 ${result.removed} 条`
        : `已删除 ${result.removed} 条（部分未同步，稍后自动重试）`
    )
  } catch (err) {
    ElMessage.error(`删除失败：${err.message}`)
  } finally {
    batchDeleting.value = false
  }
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
  else if (command === 'select') toggleSelectMode()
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

// 设置页导入数据后，列表自动重新加载
watch(dataVersion, () => load())

// 翻页后回到顶部，避免停留在长列表底部
watch(currentPage, () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
})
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
  gap: 10px;
}

.select-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 12px;
  border: 1px solid var(--page-border);
  border-radius: 10px;
  background: var(--page-surface);
  font-size: 14px;
}

.select-bar .el-button {
  margin-left: 0;
}

.record-select {
  margin-right: 2px;
}

.record-card.is-selected {
  border-color: var(--theme-accent);
}

.record-card {
  cursor: pointer;
}

.record-card {
  border-radius: 12px;
}

.record-card :deep(.el-card__body) {
  padding: 12px 16px;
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
  font-size: 13px;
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
  margin: 6px 0 4px;
  font-size: 15px;
}

.record-preview {
  margin: 0;
  color: #606266;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.hidden-input {
  display: none;
}

.pager {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.back-top {
  position: fixed;
  right: 20px;
  bottom: 24px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--page-border);
  background: var(--page-surface);
  color: var(--page-text);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  z-index: 20;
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
