<template>
  <div class="settings-view">
    <h2 class="page-title">设置</h2>

    <el-tabs v-model="settingsTab" class="settings-tabs">
      <el-tab-pane label="编辑与阅读" name="edit">
        <el-card class="settings-card">
          <template #header>外观主题</template>
          <div class="settings-form">
            <p class="settings-tip">
              换一套配色与背景（纯色或渐变），深浅色模式独立生效；选中的主题会记住。
            </p>
            <div class="theme-grid">
              <button
                v-for="item in THEMES"
                :key="item.key"
                type="button"
                class="theme-item"
                :class="{ 'is-active': colorTheme === item.key }"
                @click="setColorTheme(item.key)"
              >
                <span class="theme-item__swatch" :style="{ background: item.preview }" />
                <span class="theme-item__label">{{ item.label }}</span>
              </button>
            </div>
          </div>
        </el-card>

        <el-card class="settings-card">
          <template #header>基础</template>
          <div class="settings-row">
            <div class="settings-row__label">
              <span>Markdown 编辑与预览</span>
              <small>关闭后正文按纯文本处理，不渲染 Markdown</small>
            </div>
            <el-switch :model-value="appSettings.markdown" @change="setMarkdownEnabled" />
          </div>
          <div class="settings-divider" />
          <el-collapse v-if="appSettings.markdown" class="settings-collapse">
            <el-collapse-item title="支持哪些 Markdown 格式？" name="md">
              <table class="md-help">
                <tbody>
                  <tr>
                    <td>标题</td>
                    <td>
                      <code>#</code> ~ <code>####</code>（正文建议从
                      <code>##</code> 开始，避免与记录标题重复）
                    </td>
                  </tr>
                  <tr>
                    <td>强调</td>
                    <td><code>**加粗**</code> · <code>*斜体*</code> · <code>~~删除线~~</code></td>
                  </tr>
                  <tr>
                    <td>列表</td>
                    <td><code>- 无序项</code> · <code>1. 有序项</code>（可嵌套）</td>
                  </tr>
                  <tr>
                    <td>引用</td>
                    <td><code>&gt; 引用文字</code></td>
                  </tr>
                  <tr>
                    <td>代码</td>
                    <td><code>`行内代码`</code> · 三个反引号包裹代码块</td>
                  </tr>
                  <tr>
                    <td>链接 / 图片</td>
                    <td><code>[文字](https://…)</code> · <code>![说明](图片地址)</code></td>
                  </tr>
                  <tr>
                    <td>表格 / 分割线</td>
                    <td>GFM 表格 · <code>---</code></td>
                  </tr>
                </tbody>
              </table>
              <p class="settings-tip">
                渲染使用 marked（GFM + 自动换行）+ DOMPurify 消毒：内嵌 HTML
                会被安全过滤，不支持脚本与事件属性。
              </p>
            </el-collapse-item>
          </el-collapse>
        </el-card>

        <el-card v-if="appSettings.markdown" class="settings-card">
          <template #header>Markdown 标签</template>
          <div class="settings-form">
            <p class="settings-tip">
              关闭某项后，预览与阅读页不再渲染该标签（已写的内容不受影响，重新开启即可恢复）。
            </p>
            <div class="md-tags">
              <div
                v-for="item in mdFeatures"
                :key="item.key"
                class="md-tags__item"
                :class="{ 'is-off': !appSettings.mdTags[item.key] }"
              >
                <el-switch
                  :model-value="appSettings.mdTags[item.key]"
                  size="small"
                  @change="(value) => setMdTag(item.key, value)"
                />
                <span class="md-tags__label">{{ item.label }}</span>
              </div>
            </div>
            <div class="settings-actions">
              <el-button size="small" @click="setAllMdTags(true)">全部开启</el-button>
              <el-button size="small" @click="setAllMdTags(false)">全部关闭</el-button>
              <span class="settings-status">仅影响显示，不修改已保存的内容</span>
            </div>
          </div>
        </el-card>

        <el-card class="settings-card">
          <template #header>写记录模板</template>
          <p class="settings-tip">
            编辑页点「模板」按钮即可把这段内容插入正文；清空后该按钮会禁用。模板保存在本机浏览器，支持
            Markdown。
          </p>
          <el-input v-model="templateDraft" type="textarea" :rows="8" class="template-input" />
          <div class="settings-actions">
            <el-button size="small" type="primary" @click="saveTemplateHandler">保存</el-button>
            <el-button size="small" @click="resetTemplateHandler">恢复默认</el-button>
            <span class="settings-status">
              {{ templateDraft.trim() ? '当前已启用' : '当前已停用（空模板）' }}
            </span>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="AI" name="ai">
        <el-card class="settings-card">
          <template #header>AI 模型</template>
          <div class="settings-form">
            <div class="settings-field">
              <label class="settings-field__label">接口地址</label>
              <el-input
                v-model="aiForm.baseUrl"
                size="small"
                placeholder="https://dashscope.aliyuncs.com/compatible-mode/v1"
              />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">API Key</label>
              <el-input
                v-model="aiForm.apiKey"
                size="small"
                type="password"
                show-password
                :placeholder="
                  aiConfig.apiKeyConfigured ? '已保存，留空则不修改' : '输入你的 API Key'
                "
              />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">模型名称</label>
              <el-input v-model="aiForm.model" size="small" placeholder="qwen-plus" />
            </div>
            <div class="settings-actions">
              <el-button
                size="small"
                type="primary"
                :loading="aiSaving"
                @click="saveAiConfigHandler"
              >
                保存
              </el-button>
              <el-button size="small" :loading="aiTesting" @click="testAiConnection">
                测试连接
              </el-button>
              <span class="settings-status">
                {{ aiConfig.apiKeyConfigured ? '已接入模型' : '未配置，AI 功能使用规则降级' }}
              </span>
            </div>
          </div>
        </el-card>

        <el-card class="settings-card">
          <template #header>AI 提示词</template>
          <div class="settings-form">
            <p class="settings-tip">
              自定义每个 AI
              功能发给模型的指令；留空则使用默认提示词。保存后立即生效，只影响之后生成的内容。
            </p>
            <div v-for="item in promptItems" :key="item.key" class="settings-field">
              <div class="settings-field__head">
                <label class="settings-field__label">{{ item.label }}</label>
                <el-button size="small" link type="primary" @click="restorePrompt(item.key)">
                  恢复默认
                </el-button>
              </div>
              <el-input
                v-model="promptDraft[item.key]"
                type="textarea"
                :rows="3"
                :placeholder="promptDefaults[item.key]"
              />
            </div>
            <div class="settings-actions">
              <el-button
                size="small"
                type="primary"
                :loading="promptSaving"
                @click="savePromptsHandler"
              >
                保存
              </el-button>
              <span class="settings-status">未保存时，编辑页与日历仍沿用旧提示词</span>
            </div>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="存储与备份" name="storage">
        <el-card class="settings-card">
          <template #header>图片存储</template>
          <div class="settings-form">
            <p class="settings-tip">
              支持任意 S3 兼容存储。缤纷云示例：Endpoint https://s3.bitiful.net，Region cn-east-1。
            </p>
            <div class="settings-field">
              <label class="settings-field__label">Endpoint</label>
              <el-input
                v-model="storageForm.endpoint"
                size="small"
                placeholder="https://s3.bitiful.net"
              />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">Region</label>
              <el-input v-model="storageForm.region" size="small" placeholder="cn-east-1" />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">Bucket</label>
              <el-input v-model="storageForm.bucket" size="small" placeholder="存储桶名称" />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">AccessKey</label>
              <el-input
                v-model="storageForm.accessKeyId"
                size="small"
                :placeholder="
                  storageConfig.accessKeyConfigured ? '已保存，留空则不修改' : 'Access Key ID'
                "
              />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">SecretKey</label>
              <el-input
                v-model="storageForm.secretAccessKey"
                size="small"
                type="password"
                show-password
                :placeholder="
                  storageConfig.secretKeyConfigured ? '已保存，留空则不修改' : 'Secret Access Key'
                "
              />
            </div>
            <div class="settings-field">
              <label class="settings-field__label">公开访问域名</label>
              <el-input
                v-model="storageForm.publicBaseUrl"
                size="small"
                placeholder="留空则自动用 https://<bucket>.<Endpoint 主机>"
              />
            </div>
            <div class="settings-actions">
              <el-button
                size="small"
                type="primary"
                :loading="storageSaving"
                @click="saveStorageConfigHandler"
              >
                保存
              </el-button>
              <el-button size="small" :loading="storageTesting" @click="testStorageConnection">
                测试连接
              </el-button>
              <span class="settings-status">
                {{ storageConfig.configured ? '已接入对象存储' : '未配置' }}
              </span>
            </div>
          </div>
        </el-card>

        <el-card class="settings-card">
          <template #header>云备份</template>
          <div class="settings-form">
            <p class="settings-tip">
              把全部记录与周报月报打包成 JSON，传到图片存储的
              <code>backups/</code>
              目录：保存后 5 分钟内合并备份一次，另每天一次；只是云端副本，不影响本地数据。
            </p>
            <div class="backup-meta">
              <span v-if="!backup.configured">未配置图片存储，无法备份</span>
              <span v-else-if="!backup.at">还没有备份过</span>
              <template v-else>
                <span>最近备份 {{ backupTime }}</span>
                <span>· {{ backup.records }} 条记录 / {{ backup.reports }} 份报告</span>
                <span v-if="backup.error" class="backup-error">· 上次失败：{{ backup.error }}</span>
              </template>
            </div>
            <div class="settings-actions">
              <el-button
                size="small"
                type="primary"
                :loading="backupLoading"
                :disabled="!backup.configured"
                @click="runBackupHandler"
              >
                立即备份
              </el-button>
              <a
                v-if="backup.latestUrl"
                class="backup-link"
                :href="backup.latestUrl"
                target="_blank"
                rel="noreferrer"
              >
                查看最新备份
              </a>
            </div>
          </div>
        </el-card>

        <el-card class="settings-card">
          <template #header>数据备份</template>
          <div class="settings-row">
            <div class="settings-row__label">
              <span>导出 / 导入 JSON</span>
              <small>导出全部记录为 JSON，或从 JSON 文件导入（云端备份文件也可直接导入）</small>
            </div>
            <div class="settings-data-actions">
              <el-button size="small" @click="handleExport">导出 JSON</el-button>
              <el-button size="small" @click="triggerImport">导入 JSON</el-button>
            </div>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="importDialog.visible" title="导入记录" width="420px" align-center>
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

    <input
      ref="importInput"
      type="file"
      accept=".json,application/json"
      class="hidden-input"
      @change="onImportFile"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { runSync } from '../store/sync'
import {
  appSettings,
  resetTemplate,
  setAllMdTags,
  setMarkdownEnabled,
  setMdTag,
  setTemplate,
} from '../store/settings'
import { MD_FEATURES } from '../utils/md-features'
import { THEMES, colorTheme, setColorTheme } from '../store/theme'
import { applyImport, exportRecordsFile, previewImportText, readImportText } from '../store/backup'
import {
  fetchAiConfig,
  fetchStorageConfig,
  fetchTextBackup,
  runTextBackupNow,
  saveAiConfig as saveAiConfigApi,
  saveStorageConfig as saveStorageConfigApi,
  testAiConfig,
  testStorageConfig,
} from '../store/config'
import { fetchAiPrompts, saveAiPrompts } from '../store/server'

const aiConfig = ref({ baseUrl: '', model: '', apiKeyConfigured: false })
const settingsTab = ref('edit')
const aiForm = reactive({ baseUrl: '', apiKey: '', model: '' })
const templateDraft = ref(appSettings.template)
const mdFeatures = MD_FEATURES

const promptItems = [
  { key: 'comment', label: 'AI 评论' },
  { key: 'polish', label: 'AI 润色' },
  { key: 'tags', label: 'AI 标签' },
  { key: 'report', label: '周报 / 月报' },
]
const promptDefaults = reactive({ comment: '', polish: '', tags: '', report: '' })
const promptDraft = reactive({ comment: '', polish: '', tags: '', report: '' })
const promptSaving = ref(false)

const backup = ref({
  configured: false,
  at: 0,
  records: 0,
  reports: 0,
  latestUrl: '',
  error: '',
})
const backupLoading = ref(false)
const backupTime = computed(() =>
  backup.value.at ? new Date(backup.value.at).toLocaleString('zh-CN', { hour12: false }) : ''
)

async function loadBackup() {
  try {
    backup.value = await fetchTextBackup()
  } catch (err) {
    // 忽略：未配置或服务不可用时保持默认文案
  }
}

async function runBackupHandler() {
  backupLoading.value = true
  try {
    const result = await runTextBackupNow()
    if (result.ok) {
      backup.value = { ...backup.value, ...result, configured: true }
      ElMessage.success(`已备份 ${result.records} 条记录到云端`)
    } else {
      ElMessage.error(result.message || '备份失败')
    }
  } catch (err) {
    ElMessage.error(`备份失败：${err.message}`)
  } finally {
    backupLoading.value = false
  }
}

async function loadPrompts() {
  try {
    const data = await fetchAiPrompts()
    for (const { key } of promptItems) {
      promptDefaults[key] = data.defaults?.[key] || ''
      promptDraft[key] = data.prompts?.[key] || ''
    }
  } catch (err) {
    // 读取失败时保留默认提示词占位
  }
}

function restorePrompt(key) {
  promptDraft[key] = promptDefaults[key]
}

async function savePromptsHandler() {
  promptSaving.value = true
  try {
    const data = await saveAiPrompts({ ...promptDraft })
    for (const { key } of promptItems) {
      promptDefaults[key] = data.defaults?.[key] || promptDefaults[key]
      promptDraft[key] = data.prompts?.[key] || promptDraft[key]
    }
    ElMessage.success('提示词已保存')
  } catch (err) {
    ElMessage.error(`保存失败：${err.message}`)
  } finally {
    promptSaving.value = false
  }
}

function saveTemplateHandler() {
  setTemplate(templateDraft.value)
  ElMessage.success(
    templateDraft.value.trim() ? '模板已保存' : '模板已清空，编辑页「模板」按钮将禁用'
  )
}

function resetTemplateHandler() {
  resetTemplate()
  templateDraft.value = appSettings.template
  ElMessage.success('已恢复默认模板')
}
const aiSaving = ref(false)
const aiTesting = ref(false)

const storageConfig = ref({
  endpoint: '',
  region: '',
  bucket: '',
  publicBaseUrl: '',
  accessKeyConfigured: false,
  secretKeyConfigured: false,
  configured: false,
})
const storageForm = reactive({
  endpoint: '',
  region: '',
  bucket: '',
  accessKeyId: '',
  secretAccessKey: '',
  publicBaseUrl: '',
})
const storageSaving = ref(false)
const storageTesting = ref(false)

const importDialog = reactive({ visible: false, count: 0, invalid: 0, text: '' })
const importInput = ref(null)

onMounted(() => {
  loadSettings()
  loadPrompts()
  loadBackup()
})

function handleExport() {
  const result = exportRecordsFile()
  if (!result.ok) {
    ElMessage.warning('暂无记录可导出')
    return
  }
  ElMessage.success('已导出 JSON')
}

function triggerImport() {
  importInput.value?.click()
}

async function onImportFile(event) {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const text = await readImportText(file)
    const preview = previewImportText(text)
    importDialog.text = text
    importDialog.count = preview.count
    importDialog.invalid = preview.invalid
    importDialog.visible = true
  } catch (err) {
    ElMessage.error(`导入失败：${err.message}`)
  }
}

async function doImport(mode) {
  importDialog.visible = false
  try {
    const result = applyImport(importDialog.text, mode)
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

async function loadSettings() {
  try {
    const ai = await fetchAiConfig()
    aiConfig.value = ai
    aiForm.baseUrl = ai.baseUrl || ''
    aiForm.model = ai.model || ''
    aiForm.apiKey = ''
  } catch (err) {
    // 服务器不可用时忽略
  }
  try {
    const s3 = await fetchStorageConfig()
    storageConfig.value = s3
    storageForm.endpoint = s3.endpoint || ''
    storageForm.region = s3.region || ''
    storageForm.bucket = s3.bucket || ''
    storageForm.publicBaseUrl = s3.publicBaseUrl || ''
    storageForm.accessKeyId = ''
    storageForm.secretAccessKey = ''
  } catch (err) {
    // 服务器不可用时忽略
  }
}

async function saveAiConfigHandler() {
  aiSaving.value = true
  try {
    const saved = await saveAiConfigApi({
      baseUrl: aiForm.baseUrl,
      apiKey: aiForm.apiKey,
      model: aiForm.model,
    })
    aiConfig.value = saved
    aiForm.apiKey = ''
    ElMessage.success(saved.apiKeyConfigured ? 'AI 模型已保存' : '已保存（未填写 API Key）')
  } catch (err) {
    ElMessage.error(`保存失败：${err.message}`)
  } finally {
    aiSaving.value = false
  }
}

async function saveStorageConfigHandler() {
  storageSaving.value = true
  try {
    const saved = await saveStorageConfigApi({
      endpoint: storageForm.endpoint,
      region: storageForm.region,
      bucket: storageForm.bucket,
      accessKeyId: storageForm.accessKeyId,
      secretAccessKey: storageForm.secretAccessKey,
      publicBaseUrl: storageForm.publicBaseUrl,
    })
    storageConfig.value = saved
    storageForm.accessKeyId = ''
    storageForm.secretAccessKey = ''
    ElMessage.success(saved.configured ? '图片存储已保存' : '已保存（配置不完整）')
  } catch (err) {
    ElMessage.error(`保存失败：${err.message}`)
  } finally {
    storageSaving.value = false
  }
}

async function testAiConnection() {
  aiTesting.value = true
  try {
    const result = await testAiConfig({
      baseUrl: aiForm.baseUrl,
      apiKey: aiForm.apiKey,
      model: aiForm.model,
    })
    if (result.ok) ElMessage.success(result.message || 'AI 连接成功')
    else ElMessage.error(result.message || 'AI 连接失败')
  } catch (err) {
    ElMessage.error(`测试失败：${err.message}`)
  } finally {
    aiTesting.value = false
  }
}

async function testStorageConnection() {
  storageTesting.value = true
  try {
    const result = await testStorageConfig({
      endpoint: storageForm.endpoint,
      region: storageForm.region,
      bucket: storageForm.bucket,
      accessKeyId: storageForm.accessKeyId,
      secretAccessKey: storageForm.secretAccessKey,
    })
    if (!result.ok) ElMessage.error(result.message || '存储连接失败')
    else if (result.warning) ElMessage.warning(result.warning)
    else ElMessage.success(result.message || '存储连接成功')
  } catch (err) {
    ElMessage.error(`测试失败：${err.message}`)
  } finally {
    storageTesting.value = false
  }
}
</script>

<style scoped>
.page-title {
  margin: 0 0 16px;
  font-size: 20px;
}

.settings-card {
  margin-bottom: 16px;
  border-radius: 12px;
}

.settings-tabs {
  margin-top: 4px;
}

.settings-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.settings-row__label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-row__label small {
  color: var(--page-text-secondary);
  font-size: 12px;
}

.settings-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.settings-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.settings-field__label {
  font-size: 13px;
  color: var(--page-text-secondary);
}

.settings-field__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.md-tags {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  gap: 10px;
}

.md-tags__item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 1px dashed var(--page-border);
  border-radius: 8px;
  font-size: 13px;
  color: var(--page-text);
  background: var(--page-surface);
  transition:
    border-color 0.15s ease,
    background 0.15s ease,
    color 0.15s ease;
}

.md-tags__item:hover {
  border-color: var(--el-color-primary);
  background: var(--page-hover);
}

.md-tags__item.is-off {
  border-style: solid;
  color: var(--page-text-secondary);
}

.md-tags__label {
  line-height: 1.2;
}

.settings-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.settings-status {
  font-size: 12px;
  color: var(--page-text-secondary);
}

.backup-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
  color: var(--page-text-secondary);
}

.backup-error {
  color: var(--el-color-danger);
}

.backup-link {
  font-size: 13px;
  color: var(--el-color-primary);
  text-decoration: none;
  align-self: center;
}

.backup-link:hover {
  text-decoration: underline;
}

.settings-tip {
  margin: 0 0 4px;
  font-size: 12px;
  color: var(--page-text-secondary);
  line-height: 1.6;
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 10px;
}

.theme-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  border: 1px solid var(--page-border);
  border-radius: 10px;
  background: var(--page-surface);
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    transform 0.15s ease;
}

.theme-item:hover {
  border-color: var(--el-color-primary);
}

.theme-item.is-active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--page-accent-soft);
}

.theme-item__swatch {
  height: 40px;
  border-radius: 7px;
}

.theme-item__label {
  font-size: 12px;
  color: var(--page-text-secondary);
  text-align: center;
}

.theme-item.is-active .theme-item__label {
  color: var(--el-color-primary);
}

.settings-divider {
  height: 1px;
  background: var(--page-border);
  margin: 14px 0;
}

.settings-data-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.import-text {
  margin: 0 0 8px;
  font-size: 14px;
}

.import-hint {
  margin: 0;
  font-size: 12px;
  color: var(--page-text-secondary);
  line-height: 1.6;
}

.hidden-input {
  display: none;
}
.settings-collapse {
  border-top: none;
  border-bottom: none;
}

.md-help {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.md-help td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--page-border);
  vertical-align: top;
  line-height: 1.6;
}

.md-help td:first-child {
  width: 110px;
  color: var(--page-text-secondary);
  white-space: nowrap;
}

.md-help code {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--page-hover);
  font-size: 12px;
}

.template-input {
  width: 100%;
}

.template-input :deep(.el-textarea__inner) {
  font-family: inherit;
  line-height: 1.6;
}
</style>
