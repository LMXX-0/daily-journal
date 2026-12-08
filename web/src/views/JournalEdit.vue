<template>
  <el-card class="edit-card" shadow="never">
    <h2 class="edit-title">{{ form.id ? '编辑记录' : '新建记录' }}</h2>

    <el-form label-position="top">
      <el-form-item label="日期">
        <el-date-picker
          v-model="form.date"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择日期"
          class="full"
        />
      </el-form-item>

      <el-form-item label="标题">
        <el-input
          v-model="form.title"
          placeholder="给今天的记录起个标题（可留空）"
          clearable
          maxlength="80"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="标签">
        <div class="tag-editor">
          <el-input
            v-model="tagInput"
            placeholder="输入标签后回车添加"
            clearable
            @keyup.enter="addTag"
          />
          <div v-if="form.tags.length" class="tag-list">
            <el-tag
              v-for="(tag, index) in form.tags"
              :key="tag + index"
              closable
              @close="removeTag(index)"
            >
              {{ tag }}
            </el-tag>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="正文">
        <div class="content-editor">
          <div class="content-editor__bar">
            <el-radio-group v-if="appSettings.markdown" v-model="contentMode" size="small">
              <el-radio-button value="edit">编辑</el-radio-button>
              <el-radio-button value="preview">预览</el-radio-button>
            </el-radio-group>
            <span v-else></span>
            <div class="content-editor__tools">
              <span v-if="appSettings.markdown" class="content-editor__hint">支持 Markdown</span>
              <el-button
                size="small"
                :type="templateActive ? 'primary' : 'default'"
                :disabled="!appSettings.template.trim()"
                :title="
                  !appSettings.template.trim()
                    ? '未设置模板（可在「设置 → 写记录模板」中配置）'
                    : templateActive
                      ? '取消模板'
                      : '插入模板'
                "
                @click="toggleTemplate"
              >
                模板
              </el-button>
              <el-button size="small" :loading="uploading" @click="triggerImage"
                >插入图片</el-button
              >
              <el-button size="small" :loading="tagLoading" @click="aiTags">AI 标签</el-button>
            </div>
          </div>
          <el-input
            v-if="!appSettings.markdown || contentMode === 'edit'"
            v-model="form.content"
            type="textarea"
            :rows="12"
            :placeholder="contentPlaceholder"
          />
          <div v-else class="markdown-preview">
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div v-if="renderedContent" v-html="renderedContent" />
            <p v-else class="markdown-preview__empty">（没有内容可预览）</p>
          </div>
          <input
            ref="imageInput"
            type="file"
            accept="image/*"
            class="hidden-input"
            @change="onImageFile"
          />
        </div>
      </el-form-item>

      <el-form-item label="AI 小结">
        <div class="summary-block">
          <div class="summary-toolbar">
            <el-button size="small" :loading="aiLoading" @click="aiSummarize">
              {{ form.summary ? '重新生成' : '生成小结' }}
            </el-button>
            <el-button v-if="form.summary" size="small" @click="form.summary = ''">清空</el-button>
            <span class="summary-hint">小结单独保存、单独展示，不混在正文里</span>
          </div>
          <el-input
            v-model="form.summary"
            type="textarea"
            :rows="4"
            placeholder="点「生成小结」由 AI 生成，也可以自己改写；留空则不保存"
          />
        </div>
      </el-form-item>
    </el-form>

    <div class="edit-actions">
      <el-button @click="$router.push('/all')">返回列表</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </div>
  </el-card>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getRecord, getRecordByDate, upsertAndSync } from '../store/journal'
import { syncState } from '../store/sync'
import { appSettings } from '../store/settings'
import { uploadImage } from '../store/config'
import { suggestTags, summarizeContent } from '../store/server'
import { todayString } from '../utils/date'
import { renderMarkdown } from '../utils/markdown'
import { applyTemplate, hasTemplate, stripTemplate } from '../utils/draft'

const route = useRoute()
const router = useRouter()

const recordId = computed(() => route.params.id || null)
const tagInput = ref('')
const aiLoading = ref(false)
const tagLoading = ref(false)
const uploading = ref(false)
const imageInput = ref(null)

const form = reactive({
  id: recordId.value,
  date: todayString(),
  title: '',
  content: '',
  summary: '',
  tags: [],
})

if (recordId.value) {
  const existing = getRecord(recordId.value)
  if (existing) {
    form.date = existing.date
    form.title = existing.title
    form.content = existing.content
    form.summary = existing.summary || ''
    form.tags = [...existing.tags]
  } else {
    ElMessage.warning('未找到该记录，将作为新记录创建')
  }
} else {
  // 一天一篇：从日历指定日期或今天进入时，若该日期已有记录则直接载入编辑
  const queryDate =
    typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date)
      ? route.query.date
      : todayString()
  const existing = getRecordByDate(queryDate)
  if (existing) {
    form.id = existing.id
    form.date = existing.date
    form.title = existing.title
    form.content = existing.content
    form.summary = existing.summary || ''
    form.tags = [...existing.tags]
  } else {
    form.date = queryDate
  }
}

// 首次打开时本地缓存可能还没同步完成：记录暂缺则等同步结束后补载，避免误建重复记录
let pendingRecordId = recordId.value && !getRecord(recordId.value) ? recordId.value : ''
watch(
  () => syncState.version,
  () => {
    if (!pendingRecordId) return
    const existing = getRecord(pendingRecordId)
    if (!existing) return
    pendingRecordId = ''
    form.id = existing.id
    form.date = existing.date
    form.title = existing.title
    form.content = existing.content
    form.summary = existing.summary || ''
    form.tags = [...existing.tags]
  }
)

const contentMode = ref('edit')
const renderedContent = computed(() => renderMarkdown(form.content))
const contentPlaceholder = computed(() =>
  appSettings.markdown
    ? '支持 Markdown：用 ## 小标题、**加粗**、- 列表、`代码` 等；记录标题已单独显示，正文建议从二级标题开始'
    : '今天发生了什么、做了什么、想了些什么……'
)

function addTag() {
  const tag = tagInput.value.trim()
  if (!tag) return
  if (!form.tags.includes(tag)) {
    form.tags.push(tag)
  }
  tagInput.value = ''
}

function removeTag(index) {
  form.tags.splice(index, 1)
}

async function aiSummarize() {
  if (!form.content.trim()) {
    ElMessage.warning('正文为空，无法生成小结')
    return
  }
  const hadSummary = Boolean(form.summary.trim())
  aiLoading.value = true
  try {
    const result = await summarizeContent(form.content)
    const summary = String(result.summary || '').trim()
    if (!summary) throw new Error('未返回摘要')
    form.summary = summary
    ElMessage.success(
      result.degraded ? '已生成规则小结（未配置大模型）' : hadSummary ? '小结已更新' : '小结已生成'
    )
  } catch (err) {
    ElMessage.error(`生成小结失败：${err.message}`)
  } finally {
    aiLoading.value = false
  }
}

async function aiTags() {
  if (!form.content.trim()) {
    ElMessage.warning('正文为空，无法生成标签')
    return
  }
  tagLoading.value = true
  try {
    const result = await suggestTags(form.content)
    const tags = Array.isArray(result.tags) ? result.tags : []
    if (!tags.length) {
      ElMessage.warning('未生成标签')
      return
    }
    for (const tag of tags) {
      if (!form.tags.includes(tag)) form.tags.push(tag)
    }
    ElMessage.success(result.degraded ? '已生成规则标签（未配置大模型）' : 'AI 标签已添加')
  } catch (err) {
    ElMessage.error(`AI 标签失败：${err.message}`)
  } finally {
    tagLoading.value = false
  }
}

const templateActive = computed(() => hasTemplate(form.content, appSettings.template))

function toggleTemplate() {
  if (templateActive.value) {
    form.content = stripTemplate(form.content, appSettings.template)
    if (appSettings.markdown) contentMode.value = 'edit'
    ElMessage.success('已取消模板')
    return
  }
  form.content = applyTemplate(form.content, appSettings.template)
  if (appSettings.markdown) contentMode.value = 'edit'
  ElMessage.success('已插入模板')
}

function triggerImage() {
  imageInput.value?.click()
}

async function onImageFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    ElMessage.warning('请选择图片文件')
    return
  }
  uploading.value = true
  try {
    const result = await uploadImage(file)
    const alt = file.name.replace(/\.[^.]+$/, '')
    form.content = `${form.content.trimEnd()}\n\n![${alt}](${result.url})\n`
    if (appSettings.markdown) contentMode.value = 'preview'
    ElMessage.success('图片已上传并插入')
  } catch (err) {
    ElMessage.error(err.message || '上传失败，请先在设置中配置图片存储')
  } finally {
    uploading.value = false
  }
}

async function save() {
  if (!form.date) {
    ElMessage.warning('请先选择日期')
    return
  }
  if (!form.title.trim() && !form.content.trim()) {
    ElMessage.warning('标题和正文不能都为空')
    return
  }
  const result = await upsertAndSync(form)
  if (!result.saved) {
    ElMessage.error(result.error?.message || '保存失败')
    return
  }
  ElMessage.success(
    result.synced ? '已保存并同步到服务器' : '已保存到本地（服务器不可用，稍后自动同步）'
  )
  router.push('/all')
}
</script>

<style scoped>
.edit-card {
  border-radius: 12px;
}

.edit-title {
  margin: 4px 0 14px;
  font-size: 20px;
}

.full {
  width: 100%;
}

.edit-card :deep(.el-form-item) {
  margin-bottom: 12px;
}

.edit-card :deep(.el-textarea__inner) {
  line-height: 1.6;
}

.content-editor {
  width: 100%;
}

.content-editor__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.content-editor__hint {
  font-size: 12px;
  color: var(--page-text-secondary);
}

.content-editor__tools {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

.hidden-input {
  display: none;
}

.summary-block {
  width: 100%;
}

.summary-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.summary-hint {
  font-size: 12px;
  color: var(--page-text-secondary);
}

.markdown-preview {
  min-height: 200px;
  padding: 12px 16px;
  border: 1px solid var(--page-border);
  border-radius: 8px;
  background: var(--page-surface);
  line-height: 1.65;
  word-break: break-word;
}

.markdown-preview__empty {
  margin: 0;
  color: var(--page-text-secondary);
}

.markdown-preview :deep(h1),
.markdown-preview :deep(h2),
.markdown-preview :deep(h3),
.markdown-preview :deep(h4) {
  margin: 10px 0 4px;
  line-height: 1.35;
}

.markdown-preview :deep(h1:first-child),
.markdown-preview :deep(h2:first-child),
.markdown-preview :deep(h3:first-child),
.markdown-preview :deep(h4:first-child) {
  margin-top: 0;
}

.markdown-preview :deep(h1) {
  font-size: 18px;
}

.markdown-preview :deep(h2) {
  font-size: 16px;
}

.markdown-preview :deep(h3) {
  font-size: 15px;
}

.markdown-preview :deep(p) {
  margin: 4px 0;
}

.markdown-preview :deep(ul),
.markdown-preview :deep(ol) {
  margin: 4px 0;
  padding-left: 20px;
}

.markdown-preview :deep(li) {
  margin: 2px 0;
}

.markdown-preview :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--page-hover);
  font-size: 0.92em;
}

.markdown-preview :deep(pre) {
  padding: 12px;
  border-radius: 8px;
  background: var(--page-hover);
  overflow-x: auto;
}

.markdown-preview :deep(pre code) {
  padding: 0;
  background: transparent;
}

.markdown-preview :deep(blockquote) {
  margin: 8px 0;
  padding-left: 12px;
  border-left: 3px solid var(--page-border);
  color: var(--page-text-secondary);
}

.markdown-preview :deep(a) {
  color: #409eff;
}

.markdown-preview :deep(img) {
  max-width: 100%;
}

.markdown-preview :deep(hr) {
  border: none;
  border-top: 1px solid var(--page-border);
  margin: 12px 0;
}

.markdown-preview :deep(table) {
  border-collapse: collapse;
}

.markdown-preview :deep(th),
.markdown-preview :deep(td) {
  border: 1px solid var(--page-border);
  padding: 4px 8px;
}

.tag-editor {
  width: 100%;
}

.tag-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
</style>
