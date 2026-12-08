/** Markdown 标签分组（不依赖 marked / DOMPurify，可被设置页轻量引用） */

export const MD_FEATURES = [
  { key: 'heading', label: '标题', tags: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] },
  { key: 'bold', label: '加粗', tags: ['strong', 'b'] },
  { key: 'italic', label: '斜体', tags: ['em', 'i'] },
  { key: 'strike', label: '删除线', tags: ['del', 's'] },
  { key: 'list', label: '列表', tags: ['ul', 'ol', 'li'] },
  { key: 'quote', label: '引用', tags: ['blockquote'] },
  { key: 'code', label: '代码', tags: ['code', 'pre'] },
  { key: 'link', label: '链接', tags: ['a'] },
  { key: 'image', label: '图片', tags: ['img'] },
  { key: 'table', label: '表格', tags: ['table', 'thead', 'tbody', 'tr', 'th', 'td'] },
  { key: 'hr', label: '分隔线', tags: ['hr'] },
]

export const DEFAULT_MD_TAGS = Object.fromEntries(MD_FEATURES.map((item) => [item.key, true]))

const BASE_TAGS = ['p', 'br', 'span', 'div']

/** 根据被禁用的功能，计算允许保留的标签列表 */
export function allowedTags(disabled = []) {
  const off = new Set(disabled)
  const tags = new Set(BASE_TAGS)
  for (const feature of MD_FEATURES) {
    if (off.has(feature.key)) continue
    for (const tag of feature.tags) tags.add(tag)
  }
  return [...tags]
}
