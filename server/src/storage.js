import crypto from 'node:crypto'
import path from 'node:path'
import { HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const MAX_SIZE = 10 * 1024 * 1024

export function s3Ready(cfg) {
  return Boolean(cfg.endpoint && cfg.bucket && cfg.accessKeyId && cfg.secretAccessKey)
}

/**
 * 上传文件到 S3 兼容对象存储（缤纷云 / MinIO / R2 / OSS 等）。
 * 返回对象 key 与可访问 URL。
 */
export async function uploadToS3(buffer, originalName, contentType, cfg) {
  if (!buffer || buffer.length > MAX_SIZE) throw new Error('文件超过 10MB')
  const ext = path.extname(originalName || '').toLowerCase() || '.bin'
  const key = `journal/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}${ext}`
  return putObject(buffer, key, contentType, cfg)
}

/** 按指定 key 上传（文本备份等固定路径场景）。 */
export async function putObject(buffer, key, contentType, cfg) {
  if (!s3Ready(cfg)) throw new Error('S3 尚未配置')
  const client = new S3Client({
    region: cfg.region || 'cn-east-1',
    endpoint: cfg.endpoint,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  })

  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
    })
  )

  return { key, url: buildPublicUrl(cfg, key) }
}

/** 生成公开访问地址：优先自定义域名，否则按 S3 虚拟主机风格 https://<bucket>.<host>/<key>。 */
function buildPublicUrl(cfg, key) {
  if (cfg.publicBaseUrl) {
    return `${cfg.publicBaseUrl.replace(/\/$/, '')}/${key}`
  }
  try {
    const url = new URL(cfg.endpoint)
    return `${url.protocol}//${cfg.bucket}.${url.host}/${key}`
  } catch (err) {
    return `${cfg.endpoint.replace(/\/$/, '')}/${cfg.bucket}/${key}`
  }
}

/** 测试 S3 连接：HeadBucket 校验 Endpoint / Region / 凭据 / Bucket 是否可用。 */
export async function testS3(cfg) {
  if (!s3Ready(cfg)) {
    return { ok: false, message: '配置不完整（Endpoint / Bucket / AccessKey / SecretKey）' }
  }
  const client = new S3Client({
    region: cfg.region || 'cn-east-1',
    endpoint: cfg.endpoint,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  })
  try {
    await client.send(new HeadBucketCommand({ Bucket: cfg.bucket }))
    let warning = ''
    if (cfg.publicBaseUrl) {
      try {
        const host = new URL(cfg.publicBaseUrl).host
        if (!host.startsWith(`${cfg.bucket}.`)) {
          warning = `公开域名子域与 Bucket 不一致（应为 ${cfg.bucket}.<域名>），图片可能 403/404`
        }
      } catch (err) {
        warning = '公开域名格式不合法'
      }
    }
    return { ok: true, message: '连接成功，存储桶可访问', warning }
  } catch (err) {
    const status = err?.$metadata?.httpStatusCode
    const name = err?.name && err.name !== 'Error' ? `[${err.name}] ` : ''
    return {
      ok: false,
      message: `连接失败${status ? `（HTTP ${status}）` : ''}：${name}${err.message}`,
    }
  }
}
