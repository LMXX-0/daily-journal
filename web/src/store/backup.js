import { ref } from 'vue'
import { exportJson, importJson, listRecords, previewImport } from './journal'

/** 数据变更版本号：导入等全局操作后自增，列表页据此重新加载。 */
export const dataVersion = ref(0)

function dateStamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 导出全部记录为 JSON 文件；无记录时返回 ok:false。 */
export function exportRecordsFile() {
  const records = listRecords()
  if (records.length === 0) return { ok: false, count: 0 }

  const blob = new Blob([exportJson()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `daily-journal-${dateStamp()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  return { ok: true, count: records.length }
}

/** 读取用户选择的 JSON 文件文本。 */
export function readImportText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsText(file, 'utf-8')
  })
}

/** 预览导入结果（有效/无效条数）。 */
export function previewImportText(text) {
  return previewImport(text)
}

/** 应用导入（merge / replace），并通知其他页面刷新。 */
export function applyImport(text, mode) {
  const result = importJson(text, { mode })
  dataVersion.value += 1
  return result
}
