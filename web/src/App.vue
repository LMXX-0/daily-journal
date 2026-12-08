<template>
  <el-config-provider :locale="zhCn">
    <div class="app-shell">
      <header class="app-header">
        <div class="app-header__inner">
          <div class="app-header__left">
            <div class="brand" @click="$router.push('/')">
              <span class="brand__logo">📔</span>
              <span class="brand__name">每日记录</span>
              <span class="brand__sub">Daily Journal</span>
            </div>
            <nav class="app-nav">
              <router-link
                to="/today"
                class="app-nav__item"
                :class="{ 'is-active': navActive.today }"
                >当天</router-link
              >
              <router-link to="/all" class="app-nav__item" :class="{ 'is-active': navActive.list }"
                >全部</router-link
              >
              <router-link
                to="/calendar"
                class="app-nav__item"
                :class="{ 'is-active': navActive.calendar }"
                >日历</router-link
              >
            </nav>
          </div>
          <div class="app-header__right">
            <span class="sync-status" :class="syncState.status" :title="syncTip" @click="resync">
              {{ syncText
              }}<span v-if="syncState.status === 'synced'" class="sync-count"
                >· {{ syncState.total }} 条</span
              >
            </span>
            <el-button
              class="theme-toggle"
              circle
              text
              :title="isDark ? '切换到浅色' : '切换到深色'"
              @click="toggleTheme"
            >
              {{ isDark ? '☀️' : '🌙' }}
            </el-button>
            <el-button class="settings-toggle" circle text title="设置" @click="openSettings">
              ⚙️
            </el-button>
          </div>
        </div>
      </header>
      <main class="app-main">
        <router-view />
      </main>

      <el-dialog v-model="settingsOpen" title="设置" width="480px" align-center>
        <el-tabs v-model="settingsTab">
          <el-tab-pane label="基础" name="basic">
            <div class="settings-row">
              <div class="settings-row__label">
                <span>Markdown 编辑与预览</span>
                <small>关闭后正文按纯文本处理，不渲染 Markdown</small>
              </div>
              <el-switch :model-value="appSettings.markdown" @change="setMarkdownEnabled" />
            </div>
            <div class="settings-divider" />
            <div class="settings-row">
              <div class="settings-row__label">
                <span>数据备份</span>
                <small>导出全部记录为 JSON，或从 JSON 文件导入</small>
              </div>
              <div class="settings-data-actions">
                <el-button size="small" @click="handleExport">导出 JSON</el-button>
                <el-button size="small" @click="triggerImport">导入 JSON</el-button>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="AI 模型" name="ai">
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
          </el-tab-pane>

          <el-tab-pane label="图片存储" name="storage">
            <div class="settings-form">
              <p class="settings-tip">
                支持任意 S3 兼容存储。缤纷云示例：Endpoint https://s3.bitiful.net，Region
                cn-east-1。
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
          </el-tab-pane>
        </el-tabs>
      </el-dialog>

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
  </el-config-provider>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { runSync, syncState } from './store/sync'
import { initTheme, isDark, toggleTheme } from './store/theme'
import { appSettings, initSettings, setMarkdownEnabled } from './store/settings'
import { applyImport, exportRecordsFile, previewImportText, readImportText } from './store/backup'
import {
  fetchAiConfig,
  fetchStorageConfig,
  saveAiConfig as saveAiConfigApi,
  saveStorageConfig as saveStorageConfigApi,
  testAiConfig,
  testStorageConfig,
} from './store/config'

initTheme()
initSettings()

const settingsOpen = ref(false)
const settingsTab = ref('basic')
const route = useRoute()

const aiConfig = ref({ baseUrl: '', model: '', apiKeyConfigured: false })
const aiForm = reactive({ baseUrl: '', apiKey: '', model: '' })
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

function openSettings() {
  settingsOpen.value = true
  loadSettings()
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

const navActive = computed(() => ({
  today: route.path.startsWith('/today'),
  list: route.path.startsWith('/all') || route.path.startsWith('/edit'),
  calendar: route.path.startsWith('/calendar'),
}))

const syncText = computed(() => {
  if (syncState.status === 'synced') return '已同步'
  if (syncState.status === 'offline') return '离线'
  return '同步中…'
})

const syncTip = computed(() =>
  syncState.status === 'offline'
    ? '无法连接服务器，数据暂存本地，服务器恢复后会自动同步。点击重试。'
    : '数据已同步到服务器。点击重新同步。'
)

function resync() {
  runSync().catch(() => {})
}

onMounted(resync)
</script>

<style scoped>
.app-shell {
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: var(--page-surface);
  border-bottom: 1px solid var(--page-border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.app-header__inner {
  max-width: 880px;
  margin: 0 auto;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.app-header__left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.app-nav {
  display: flex;
  gap: 4px;
}

.app-nav__item {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 14px;
  color: var(--page-text-secondary);
  text-decoration: none;
  white-space: nowrap;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.app-nav__item:hover {
  background: var(--page-hover);
}

.app-nav__item.is-active {
  color: #409eff;
  background: var(--page-accent-soft);
  font-weight: 600;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  user-select: none;
}

.brand__logo {
  font-size: 22px;
}

.brand__name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.brand__sub {
  font-size: 12px;
  color: var(--page-text-secondary);
  margin-top: 4px;
}

.sync-status {
  font-size: 13px;
  padding: 4px 12px;
  border-radius: 999px;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.sync-status.syncing {
  color: #909399;
  background: var(--page-hover);
}

.sync-status.synced {
  color: #529b2e;
  background: rgba(82, 155, 46, 0.14);
}

.sync-status.offline {
  color: #e6a23c;
  background: rgba(230, 162, 60, 0.14);
}

.app-header__right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-toggle {
  font-size: 15px;
}

.settings-toggle {
  font-size: 15px;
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

.settings-tip {
  margin: 0 0 4px;
  font-size: 12px;
  color: var(--page-text-secondary);
  line-height: 1.6;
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

.app-main {
  flex: 1;
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  padding: 24px;
}

@media (max-width: 560px) {
  .app-header__inner {
    padding: 10px 12px;
    gap: 8px;
    flex-wrap: wrap;
  }

  .brand__sub {
    display: none;
  }

  .brand__logo {
    font-size: 18px;
  }

  .brand__name {
    font-size: 16px;
  }

  .app-header__left {
    gap: 8px;
    flex-wrap: wrap;
  }

  .app-nav__item {
    padding: 4px 8px;
    font-size: 13px;
  }

  .app-header__right {
    gap: 4px;
  }

  .sync-status {
    font-size: 12px;
    padding: 3px 8px;
  }

  /* 同步正常时隐藏徽标，保持顶栏干净；离线/同步中才显示 */
  .sync-status.synced {
    display: none;
  }

  .sync-count {
    display: none;
  }

  .app-main {
    padding: 16px;
  }
}
</style>
