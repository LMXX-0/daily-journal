import crypto from 'node:crypto'
import path from 'node:path'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const MAX_SIZE = 10 * 1024 * 1024

export function s3Ready(cfg) {
  return Boolean(cfg.endpoint && cfg.bucket && cfg.accessKeyId && cfg.secretAccessKey)
}

/**
 * 上传文件到 S3 兼容对象存储（缤纷云 / MinIO / R2 / OSS 等）。
 * 返回对象 key 与可访问 URL。
 */
export async function uploadToS3(buffer, originalName, contentType, cfg) {
  if (!s3Ready(cfg)) throw new Error('S3 尚未配置')
  if (!buffer || buffer.length > MAX_SIZE) throw new Error('文件超过 10MB')

  const client = new S3Client({
    region: cfg.region || 'cn-east-1',
    endpoint: cfg.endpoint,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  })

  const ext = path.extname(originalName || '').toLowerCase() || '.bin'
  const key = `journal/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}${ext}`

  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
    })
  )

  const base = (cfg.publicBaseUrl || `${cfg.endpoint.replace(/\/$/, '')}/${cfg.bucket}`).replace(
    /\/$/,
    ''
  )
  return { key, url: `${base}/${key}` }
}
