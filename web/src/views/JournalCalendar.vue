<template>
  <div class="calendar-page">
    <el-card class="calendar-card" shadow="never">
      <div class="calendar-head">
        <div class="month-nav">
          <el-button circle :aria-label="viewMode === 'month' ? '上个月' : '上一周'" @click="prev"
            >‹</el-button
          >
          <span class="month-title">{{ title }}</span>
          <el-button circle :aria-label="viewMode === 'month' ? '下个月' : '下一周'" @click="next"
            >›</el-button
          >
        </div>
        <div class="calendar-actions">
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button value="month">月</el-radio-button>
            <el-radio-button value="week">周</el-radio-button>
          </el-radio-group>
          <el-button @click="goToday">今天</el-button>
          <el-button :loading="report.loading" @click="openReport">
            {{ viewMode === 'week' ? 'AI 周报' : 'AI 月报' }}
          </el-button>
          <el-button type="primary" @click="$router.push('/edit')">写今日记录</el-button>
        </div>
      </div>

      <div class="stats">
        <span
          >总记录 <strong>{{ records.length }}</strong> 条</span
        >
        <span
          >{{ rangeLabel }} <strong>{{ rangeCount }}</strong> 条</span
        >
        <span
          >连续记录 <strong>{{ streak }}</strong> 天</span
        >
      </div>

      <div class="weekday-row">
        <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
      </div>

      <div class="day-grid" :class="{ 'is-week': viewMode === 'week' }">
        <button
          v-for="(cell, index) in cells"
          :key="index"
          type="button"
          class="day-cell"
          :class="{
            'is-blank': !cell,
            'is-today': cell && cell.date === today,
            'has-record': cell && recordByDate.has(cell.date),
            'is-week': viewMode === 'week',
          }"
          :disabled="!cell"
          @click="onDayClick(cell)"
        >
          <span v-if="cell" class="day-number">{{ cell.day }}</span>
          <span v-if="cell && recordByDate.has(cell.date)" class="day-dot" />
          <span
            v-if="viewMode === 'week' && cell && recordByDate.get(cell.date)"
            class="week-title"
          >
            {{ recordByDate.get(cell.date).title || '（无标题）' }}
          </span>
        </button>
      </div>

      <p class="calendar-hint">点击有记录的日期可查看全文；点击空白日期可新建当天记录。</p>
    </el-card>

    <div v-if="report.visible" ref="reportEl" class="report-block">
      <el-card class="report-card" shadow="never">
        <div class="report-head">
          <span class="report-title">{{ reportTitle }}</span>
          <div class="report-actions">
            <el-button
              size="small"
              :loading="report.generating"
              :disabled="report.loading"
              @click="generate"
            >
              {{ report.text.trim() ? '重新生成' : '生成' }}
            </el-button>
            <el-button
              size="small"
              type="primary"
              :disabled="report.loading || report.generating || !report.dirty"
              @click="saveReportText"
            >
              保存
            </el-button>
            <el-button size="small" @click="report.visible = false">收起</el-button>
          </div>
        </div>
        <p class="report-meta">
          <template v-if="report.loading">加载中…</template>
          <template v-else>
            共 {{ report.count }} 篇记录<span v-if="report.degraded"> · 规则摘要</span>
            <span v-if="report.dirty"> · 未保存</span>
            <span v-else-if="report.savedAt"> · 已保存</span>
          </template>
        </p>
        <el-input
          v-model="report.text"
          type="textarea"
          :rows="8"
          class="report-text"
          placeholder="点「生成」用 AI 汇总这段时间的记录，也可以直接手动写，写完点「保存」。"
          @input="report.dirty = true"
        />
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { listRecords } from '../store/journal'
import { syncState } from '../store/sync'
import { fetchSavedReport, generateReport, saveReportContent } from '../store/server'
import { formatDate, todayString } from '../utils/date'

const router = useRouter()
const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const today = todayString()

const now = new Date()
const viewMode = ref('month')
const cursor = ref(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
const records = ref([])
const report = reactive({
  visible: false,
  loading: false,
  generating: false,
  text: '',
  count: 0,
  degraded: false,
  dirty: false,
  savedAt: 0,
})
const reportEl = ref(null)

const year = computed(() => cursor.value.getFullYear())
const month = computed(() => cursor.value.getMonth())

function load() {
  records.value = listRecords()
}

onMounted(load)
watch(
  () => syncState.version,
  () => load()
)

// 日期 -> 记录（同日多条取更新较新的一条）
const recordByDate = computed(() => {
  const map = new Map()
  for (const record of records.value) {
    const existing = map.get(record.date)
    if (!existing || (record.updatedAt || 0) >= (existing.updatedAt || 0)) {
      map.set(record.date, record)
    }
  }
  return map
})

function startOfWeek(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay())
}

const weekCells = computed(() => {
  const start = startOfWeek(cursor.value)
  const list = []
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    list.push({ day: d.getDate(), date: formatDate(d) })
  }
  return list
})

const monthCells = computed(() => {
  const first = new Date(year.value, month.value, 1)
  const startWeekday = first.getDay()
  const daysInMonth = new Date(year.value, month.value + 1, 0).getDate()

  const list = []
  for (let i = 0; i < startWeekday; i += 1) list.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    list.push({ day, date: formatDate(new Date(year.value, month.value, day)) })
  }
  return list
})

const cells = computed(() => (viewMode.value === 'month' ? monthCells.value : weekCells.value))

/** ISO-8601 周序号（周一为一周起始，跨年按 ISO 周所属年份） */
function isoWeekInfo(date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((target - yearStart) / 86400000 + 1) / 7)
  return { year: target.getUTCFullYear(), week }
}

const title = computed(() => {
  if (viewMode.value === 'month') return `${year.value} 年 ${month.value + 1} 月`
  const { year: weekYear, week } = isoWeekInfo(cursor.value)
  const first = weekCells.value[0].date.slice(5)
  const last = weekCells.value[6].date.slice(5)
  return `${weekYear} 年第 ${week} 周 · ${first} ~ ${last}`
})

const rangeLabel = computed(() => (viewMode.value === 'month' ? '本月' : '本周'))

const rangeCount = computed(() => {
  if (viewMode.value === 'month') {
    const prefix = `${year.value}-${String(month.value + 1).padStart(2, '0')}`
    return records.value.filter((record) => record.date.startsWith(prefix)).length
  }
  const dates = new Set(weekCells.value.map((cell) => cell.date))
  return records.value.filter((record) => dates.has(record.date)).length
})

// 当前视图对应的统计区间：周视图 = 本周日~周六，月视图 = 当月 1 日~月末
const period = computed(() => {
  if (viewMode.value === 'week') {
    const start = startOfWeek(cursor.value)
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
    return {
      from: formatDate(start),
      to: formatDate(end),
      label: `${formatDate(start)} ~ ${formatDate(end)}`,
    }
  }
  const start = new Date(year.value, month.value, 1)
  const end = new Date(year.value, month.value + 1, 0)
  return {
    from: formatDate(start),
    to: formatDate(end),
    label: `${year.value} 年 ${month.value + 1} 月`,
  }
})

const reportTitle = computed(() =>
  viewMode.value === 'week' ? `AI 周报 · ${period.value.label}` : `AI 月报 · ${period.value.label}`
)

const periodKey = computed(() => {
  if (viewMode.value === 'week') {
    const { year: weekYear, week } = isoWeekInfo(cursor.value)
    return { type: 'week', key: `${weekYear}-W${String(week).padStart(2, '0')}` }
  }
  return { type: 'month', key: `${year.value}-${String(month.value + 1).padStart(2, '0')}` }
})

/** 打开面板时只读取已保存的报告，不自动调用大模型 */
async function loadSavedReport() {
  report.loading = true
  report.dirty = false
  report.degraded = false
  report.savedAt = 0
  report.count = rangeCount.value
  try {
    const saved = await fetchSavedReport(periodKey.value.type, periodKey.value.key)
    report.text = saved?.content || ''
    report.savedAt = Number(saved?.updatedAt) || 0
  } catch (err) {
    report.text = ''
  } finally {
    report.loading = false
  }
}

async function openReport() {
  report.visible = true
  await loadSavedReport()
  nextTick(() => reportEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

/** 手动生成：只有点这个按钮才会调用大模型 */
async function generate() {
  report.generating = true
  try {
    const result = await generateReport(period.value.from, period.value.to, period.value.label)
    report.count = Number(result.count) || report.count
    report.degraded = Boolean(result.degraded)
    report.text = result.report || ''
    report.dirty = true
  } catch (err) {
    ElMessage.error(`生成失败：${err.message}`)
  } finally {
    report.generating = false
  }
}

async function saveReportText() {
  if (!report.text.trim()) {
    ElMessage.warning('报告为空，没什么可保存的')
    return
  }
  try {
    const saved = await saveReportContent(periodKey.value.type, periodKey.value.key, report.text)
    report.savedAt = Number(saved?.updatedAt) || Date.now()
    report.dirty = false
    ElMessage.success('报告已保存')
  } catch (err) {
    ElMessage.error(`保存失败：${err.message}`)
  }
}

// 切换周/月或翻周期时，重新读取该周期已保存的报告（不自动生成）
watch(period, () => {
  if (report.visible) loadSavedReport()
})

// 从今天（若今天未记录则从昨天）向前数连续有记录的天数
const streak = computed(() => {
  const dates = new Set(records.value.map((record) => record.date))
  const cursorDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!dates.has(formatDate(cursorDate))) {
    cursorDate.setDate(cursorDate.getDate() - 1)
  }
  let count = 0
  while (dates.has(formatDate(cursorDate))) {
    count += 1
    cursorDate.setDate(cursorDate.getDate() - 1)
  }
  return count
})

function prev() {
  if (viewMode.value === 'month') {
    cursor.value = new Date(year.value, month.value - 1, 1)
  } else {
    cursor.value = new Date(
      cursor.value.getFullYear(),
      cursor.value.getMonth(),
      cursor.value.getDate() - 7
    )
  }
}

function next() {
  if (viewMode.value === 'month') {
    cursor.value = new Date(year.value, month.value + 1, 1)
  } else {
    cursor.value = new Date(
      cursor.value.getFullYear(),
      cursor.value.getMonth(),
      cursor.value.getDate() + 7
    )
  }
}

function goToday() {
  cursor.value = new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function onDayClick(cell) {
  if (!cell) return
  const existing = recordByDate.value.get(cell.date)
  if (existing) {
    router.push(`/view/${existing.id}`)
  } else {
    router.push({ path: '/edit', query: { date: cell.date } })
  }
}
</script>

<style scoped>
.calendar-card {
  border-radius: 12px;
}

.calendar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.month-nav {
  display: flex;
  align-items: center;
  gap: 12px;
}

.month-title {
  font-size: 16px;
  font-weight: 600;
  min-width: 110px;
  text-align: center;
}

.calendar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stats {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  color: var(--page-text-secondary);
  font-size: 14px;
  margin-bottom: 16px;
}

.stats strong {
  color: var(--page-text);
}

.weekday-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
  margin-bottom: 6px;
}

.weekday-row span {
  text-align: center;
  font-size: 13px;
  color: var(--page-text-secondary);
}

.day-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}

.day-grid.is-week {
  gap: 8px;
}

.day-cell {
  aspect-ratio: 1 / 1;
  border: 1px solid var(--page-border);
  border-radius: 8px;
  background: var(--page-surface);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  font-size: 14px;
  color: var(--page-text);
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.day-cell.is-week {
  aspect-ratio: auto;
  min-height: 120px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 6px;
  padding: 8px;
}

.day-cell:hover:not(:disabled) {
  border-color: #c0c4cc;
}

.day-cell.is-blank {
  border: none;
  background: transparent;
  cursor: default;
}

.day-cell.is-today {
  outline: 2px solid var(--theme-accent);
  outline-offset: -2px;
}

.day-cell.has-record {
  border-color: var(--theme-accent);
  background: var(--page-accent-soft);
}

.day-number {
  line-height: 1;
}

.day-dot {
  position: absolute;
  bottom: 6px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--theme-accent);
}

.day-cell.is-week .day-dot {
  bottom: auto;
  top: 8px;
  right: 8px;
}

.week-title {
  font-size: 12px;
  line-height: 1.4;
  color: var(--page-text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.calendar-hint {
  margin: 14px 0 0;
  color: var(--page-text-secondary);
  font-size: 13px;
}

.report-block {
  margin-top: 16px;
}

.report-card {
  border-radius: 12px;
}

.report-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.report-title {
  font-size: 15px;
  font-weight: 600;
}

.report-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.report-meta {
  margin: 0 0 8px;
  color: var(--page-text-secondary);
  font-size: 13px;
}
.report-text {
  width: 100%;
}

.report-text :deep(.el-textarea__inner) {
  font-family: inherit;
  font-size: 14px;
  line-height: 1.7;
  padding: 12px;
  border: none;
  border-radius: 8px;
  background: var(--page-hover);
  box-shadow: none;
  resize: vertical;
}

@media (max-width: 560px) {
  .calendar-head {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .month-nav {
    justify-content: space-between;
  }

  .calendar-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .calendar-actions .el-button {
    flex: 1;
    margin-left: 0;
  }

  .calendar-actions .el-radio-group {
    flex: 1 1 100%;
  }

  .stats {
    gap: 12px;
    font-size: 13px;
  }

  .day-cell.is-week {
    min-height: 92px;
  }

  .week-title {
    -webkit-line-clamp: 2;
  }
}
</style>
