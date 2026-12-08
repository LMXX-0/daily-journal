const DEFAULT_BASE = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const DEFAULT_MODEL = 'qwen-plus'

/** 各 AI 功能的默认提示词；设置页可自定义，存 app_setting 的 ai_prompts。 */
export const DEFAULT_PROMPTS = {
  comment:
    '你是中文写作助手。请用不超过 3 句话给下面这段日记写一段评论：先点出今天最值得肯定的一点，再给一句具体、不说教的建议。不要复述细节，直接输出评论文字。',
  polish:
    '你是中文写作助手。请在保留原意和事实的前提下润色下面的日记：让语句更通顺、去掉口语赘词、保持第一人称和原有段落结构；不要添加原文没有的信息，不要输出任何解释，只输出润色后的正文。',
  tags: '你是中文标签助手。请为下面这段日记生成 2~3 个简短的中文标签（每个 2~4 字），用英文逗号分隔，只输出标签本身，不要解释。',
  report:
    '你是中文写作助手。请根据下面这段时间的日记，写一份简短的总结报告（200 字以内），包含：主要事件、收获、待改进。不要逐条复述。',
}

const TAG_KEYWORDS = {
  工作: ['工作', '项目', '会议', '周报', 'bug', '上线', '需求', '开发', '测试', '部署', '同事'],
  学习: ['学习', '课', '考试', '复习', '作业', '论文', '教程'],
  阅读: ['读', '书', '小说', '文章', '笔记', '图书馆'],
  运动: ['跑步', '健身', '运动', '打球', '散步', '游泳', '骑车', '锻炼'],
  生活: ['吃', '做饭', '睡', '购物', '收拾', '整理', '房间', '菜', '家务'],
}

function pickPrompt(prompt, fallback) {
  const value = String(prompt || '').trim()
  return value || fallback
}

async function chat(messages, cfg) {
  const baseUrl = (cfg.baseUrl || DEFAULT_BASE).replace(/\/$/, '')
  const model = cfg.model || DEFAULT_MODEL
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.3 }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    return String(data?.choices?.[0]?.message?.content || '').trim()
  } finally {
    clearTimeout(timer)
  }
}

function cleanText(content) {
  return String(content || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 无大模型时的规则评论：清理 Markdown 后取前 100 字。 */
function fallbackComment(content) {
  const text = cleanText(content)
  if (!text) return ''
  return text.length > 100 ? `${text.slice(0, 100)}…` : text
}

/** 无大模型时的「润色」：只做空白整理，不编造内容。 */
function fallbackPolish(content) {
  return String(content || '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** 无大模型时的规则标签：按关键词命中归类。 */
function fallbackTags(content) {
  const text = String(content || '')
  const tags = []
  for (const [tag, words] of Object.entries(TAG_KEYWORDS)) {
    if (words.some((word) => text.includes(word))) tags.push(tag)
  }
  return tags.slice(0, 3)
}

function fallbackReport(records) {
  if (!records.length) return ''
  const dates = records.map((record) => record.date).sort()
  const from = dates[0]
  const to = dates[dates.length - 1]
  const titles = records
    .map((record) => record.title || '（无标题）')
    .slice(0, 6)
    .join('、')
  return `这段时间（${from} ~ ${to}）共记录了 ${records.length} 篇。主要写了：${titles}。继续保持记录的习惯。`
}

/** 生成一段评论（原「AI 总结」）；未配置模型时降级为规则评论。 */
export async function comment(content, cfg = {}, prompt = '') {
  const text = String(content || '').trim()
  if (!text) return { comment: '', degraded: false }
  if (!cfg.apiKey) return { comment: fallbackComment(text), degraded: true }
  try {
    const value = await chat(
      [
        { role: 'system', content: pickPrompt(prompt, DEFAULT_PROMPTS.comment) },
        { role: 'user', content: text.slice(0, 6000) },
      ],
      cfg
    )
    if (!value) throw new Error('空响应')
    return { comment: value, degraded: false }
  } catch (err) {
    console.warn('[ai] 评论失败，降级：', err.message)
    return { comment: fallbackComment(text), degraded: true }
  }
}

/** 润色正文；未配置模型时只做空白整理。 */
export async function polish(content, cfg = {}, prompt = '') {
  const text = String(content || '').trim()
  if (!text) return { text: '', degraded: false }
  if (!cfg.apiKey) return { text: fallbackPolish(text), degraded: true }
  try {
    const value = await chat(
      [
        { role: 'system', content: pickPrompt(prompt, DEFAULT_PROMPTS.polish) },
        { role: 'user', content: text.slice(0, 6000) },
      ],
      cfg
    )
    if (!value) throw new Error('空响应')
    return { text: value, degraded: false }
  } catch (err) {
    console.warn('[ai] 润色失败，降级：', err.message)
    return { text: text, degraded: true }
  }
}

/** 生成 2~3 个标签；未配置模型时降级为关键词匹配。 */
export async function suggestTags(content, cfg = {}, prompt = '') {
  const text = String(content || '').trim()
  if (!text) return { tags: [], degraded: false }
  if (!cfg.apiKey) return { tags: fallbackTags(text), degraded: true }
  try {
    const raw = await chat(
      [
        { role: 'system', content: pickPrompt(prompt, DEFAULT_PROMPTS.tags) },
        { role: 'user', content: text.slice(0, 4000) },
      ],
      cfg
    )
    const tags = raw
      .split(/[,，、\s]+/)
      .map((tag) => tag.replace(/^[#\-\s]+/, '').trim())
      .filter((tag) => tag && tag.length <= 8)
      .slice(0, 3)
    if (!tags.length) throw new Error('空标签')
    return { tags, degraded: false }
  } catch (err) {
    console.warn('[ai] 标签失败，降级：', err.message)
    return { tags: fallbackTags(text), degraded: true }
  }
}

/** 测试 AI 连接：发一次最小对话，返回是否可用。 */
export async function testConnection(cfg = {}) {
  if (!cfg.apiKey) return { ok: false, message: '未填写 API Key' }
  const started = Date.now()
  try {
    const reply = await chat([{ role: 'user', content: 'ping' }], cfg)
    const latency = Date.now() - started
    return {
      ok: true,
      message: `连接成功（${latency}ms）${reply ? '，模型已响应' : ''}`,
      latency,
    }
  } catch (err) {
    return { ok: false, message: `连接失败：${err.message}` }
  }
}

/** 根据一段时间内的记录生成周报/月报；未配置模型时降级为规则汇总。 */
export async function generateReport(records, label = '', cfg = {}, prompt = '') {
  if (!records || records.length === 0) return { report: '', degraded: false, count: 0 }
  if (!cfg.apiKey) return { report: fallbackReport(records), degraded: true, count: records.length }

  const corpus = records
    .map(
      (record) =>
        `${record.date} ${record.title || ''}：${String(record.content || '').slice(0, 300)}`
    )
    .join('\n')
    .slice(0, 8000)

  try {
    const report = await chat(
      [
        { role: 'system', content: pickPrompt(prompt, DEFAULT_PROMPTS.report) },
        { role: 'user', content: `时间范围：${label || '这段时间'}\n\n${corpus}` },
      ],
      cfg
    )
    if (!report) throw new Error('空响应')
    return { report, degraded: false, count: records.length }
  } catch (err) {
    console.warn('[ai] 报告失败，降级：', err.message)
    return { report: fallbackReport(records), degraded: true, count: records.length }
  }
}
