import { getSetting, setSetting } from './repo.js'
import { DEFAULT_PROMPTS } from './ai.js'

const DEFAULT_AI_BASE = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const DEFAULT_AI_MODEL = 'qwen-plus'
const DEFAULT_S3_REGION = 'cn-east-1'

function parse(json) {
  if (!json) return {}
  try {
    const value = JSON.parse(json)
    return value && typeof value === 'object' ? value : {}
  } catch (err) {
    return {}
  }
}

// ---------- AI 模型配置 ----------

export async function getAiConfig() {
  const stored = parse(await getSetting('ai'))
  return {
    baseUrl: stored.baseUrl || process.env.AI_BASE_URL || DEFAULT_AI_BASE,
    apiKey: stored.apiKey || process.env.AI_API_KEY || process.env.DASHSCOPE_API_KEY || '',
    model: stored.model || process.env.AI_MODEL || DEFAULT_AI_MODEL,
  }
}

export async function saveAiConfig({ baseUrl, apiKey, model } = {}) {
  const current = parse(await getSetting('ai'))
  const next = {
    baseUrl: baseUrl !== undefined ? String(baseUrl).trim() : current.baseUrl || '',
    model: model !== undefined ? String(model).trim() : current.model || '',
    apiKey: String(apiKey || '').trim() || current.apiKey || '',
  }
  await setSetting('ai', JSON.stringify(next))
  return { ...next }
}

export function maskAiConfig(cfg) {
  return {
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    apiKeyConfigured: Boolean(cfg.apiKey),
  }
}

// ---------- AI 提示词 ----------

/** 读取提示词（缺省/空值回落到默认提示词）。 */
export async function getAiPrompts() {
  const stored = parse(await getSetting('ai_prompts'))
  const prompts = { ...DEFAULT_PROMPTS }
  for (const key of Object.keys(DEFAULT_PROMPTS)) {
    const value = stored[key]
    if (typeof value === 'string' && value.trim()) prompts[key] = value
  }
  return prompts
}

/** 保存提示词；传空字符串表示恢复该功能的默认提示词。 */
export async function saveAiPrompts(patch = {}) {
  const current = await getAiPrompts()
  const next = { ...current }
  for (const key of Object.keys(DEFAULT_PROMPTS)) {
    if (patch[key] !== undefined) {
      const value = String(patch[key]).trim()
      next[key] = value || DEFAULT_PROMPTS[key]
    }
  }
  await setSetting('ai_prompts', JSON.stringify(next))
  return next
}

// ---------- 图片存储（S3 兼容）配置 ----------

export async function getS3Config() {
  const stored = parse(await getSetting('s3'))
  return {
    endpoint: stored.endpoint || process.env.S3_ENDPOINT || '',
    region: stored.region || process.env.S3_REGION || DEFAULT_S3_REGION,
    bucket: stored.bucket || process.env.S3_BUCKET || '',
    accessKeyId: stored.accessKeyId || process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: stored.secretAccessKey || process.env.S3_SECRET_ACCESS_KEY || '',
    publicBaseUrl: stored.publicBaseUrl || process.env.S3_PUBLIC_BASE_URL || '',
  }
}

export async function saveS3Config(fields = {}) {
  const current = parse(await getSetting('s3'))
  const pick = (value, fallback) => (value !== undefined ? String(value).trim() : fallback)
  const next = {
    endpoint: pick(fields.endpoint, current.endpoint || ''),
    region: pick(fields.region, current.region || ''),
    bucket: pick(fields.bucket, current.bucket || ''),
    publicBaseUrl: pick(fields.publicBaseUrl, current.publicBaseUrl || ''),
    accessKeyId: String(fields.accessKeyId || '').trim() || current.accessKeyId || '',
    secretAccessKey: String(fields.secretAccessKey || '').trim() || current.secretAccessKey || '',
  }
  await setSetting('s3', JSON.stringify(next))
  return { ...next }
}

export function maskS3Config(cfg) {
  return {
    endpoint: cfg.endpoint,
    region: cfg.region,
    bucket: cfg.bucket,
    publicBaseUrl: cfg.publicBaseUrl,
    accessKeyConfigured: Boolean(cfg.accessKeyId),
    secretKeyConfigured: Boolean(cfg.secretAccessKey),
    configured: Boolean(cfg.endpoint && cfg.bucket && cfg.accessKeyId && cfg.secretAccessKey),
  }
}

// ---------- 文本云备份状态 ----------

export async function getTextBackupState() {
  const stored = parse(await getSetting('text_backup'))
  return {
    at: Number(stored.at) || 0,
    key: stored.key || '',
    url: stored.url || '',
    latestUrl: stored.latestUrl || '',
    records: Number(stored.records) || 0,
    reports: Number(stored.reports) || 0,
    bytes: Number(stored.bytes) || 0,
    reason: stored.reason || '',
    error: stored.error || '',
  }
}

export async function saveTextBackupState(state = {}) {
  const next = { ...state }
  await setSetting('text_backup', JSON.stringify(next))
  return next
}
