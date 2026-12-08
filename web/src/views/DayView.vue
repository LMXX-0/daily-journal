<template>
  <div class="day-page">
    <el-card class="day-card" shadow="never">
      <div class="day-head">
        <div class="day-nav">
          <div class="day-nav__group">
            <el-button aria-label="前一天" title="前一天" @click="shift(-1)">‹</el-button>
            <div class="day-date-wrap">
              <el-button class="day-date-btn" title="选择日期" @click="openPicker">
                <span>{{ shortDateLabel }}</span>
                <el-icon class="day-date-btn__caret"><ArrowDown /></el-icon>
              </el-button>
              <div v-if="pickerOpen" class="picker-mask" @click="pickerOpen = false" />
              <div v-if="pickerOpen" class="day-panel" @click.stop>
                <div class="day-panel__head">
                  <button type="button" class="picker-nav" @click="shiftMonth(-1)">‹</button>
                  <span class="picker-title">{{ pickerYear }} 年 {{ pickerMonth + 1 }} 月</span>
                  <button type="button" class="picker-nav" @click="shiftMonth(1)">›</button>
                </div>
                <div class="picker-weekdays">
                  <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
                </div>
                <div class="picker-grid">
                  <template v-for="(cell, index) in pickerCells" :key="index">
                    <span v-if="!cell" class="picker-blank" />
                    <button
                      v-else
                      type="button"
                      class="picker-cell"
                      :class="{
                        'has-record': recordDates.has(cell.date),
                        'is-today': cell.date === today,
                        'is-selected': cell.date === dateModel,
                      }"
                      @click="pickDate(cell.date)"
                    >
                      {{ cell.day }}
                    </button>
                  </template>
                </div>
              </div>
            </div>
            <el-button aria-label="后一天" title="后一天" @click="shift(1)">›</el-button>
          </div>
          <el-button link :disabled="isToday" class="day-today" @click="goToday">今天</el-button>
        </div>
        <div class="day-actions">
          <el-button type="primary" @click="primaryAction">
            {{ record ? '编辑' : '写这天的记录' }}
          </el-button>
        </div>
      </div>

      <template v-if="record">
        <h2 v-if="record.title" class="day-title">{{ record.title }}</h2>
        <div v-if="record.tags.length" class="day-tags">
          <el-tag v-for="tag in record.tags" :key="tag" size="small" effect="plain">{{
            tag
          }}</el-tag>
        </div>
        <!-- eslint-disable vue/no-v-html -->
        <div v-if="appSettings.markdown" class="day-content day-content--md" v-html="rendered" />
        <!-- eslint-enable vue/no-v-html -->
        <p v-else class="day-content">{{ record.content }}</p>

        <div v-if="record.comment" class="day-comment">
          <div class="day-comment__label">评论</div>
          <!-- eslint-disable vue/no-v-html -->
          <div
            v-if="appSettings.markdown"
            class="day-comment__body day-comment__body--md"
            v-html="renderedComment"
          />
          <!-- eslint-enable vue/no-v-html -->
          <p v-else class="day-comment__body">{{ record.comment }}</p>
        </div>
      </template>

      <el-empty v-else description="这天还没有记录，写点什么吧" />

      <div class="day-footer">
        <el-button link type="primary" @click="$router.push('/all')">查看全部记录</el-button>
        <el-button link type="primary" @click="$router.push('/calendar')">去日历</el-button>
        <el-button v-if="record" link type="primary" @click="$router.push(`/view/${record.id}`)">
          阅读页
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDown } from '@element-plus/icons-vue'
import { getRecordByDate, listRecords } from '../store/journal'
import { syncState } from '../store/sync'
import { appSettings, getDisabledMdTags } from '../store/settings'
import { renderMarkdown } from '../utils/markdown'
import { formatDate, todayString } from '../utils/date'

const route = useRoute()
const router = useRouter()

const today = todayString()
const record = ref(null)
const records = ref([])
const dateModel = ref(today)

const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const pickerOpen = ref(false)
const pickerYear = ref(Number(today.slice(0, 4)))
const pickerMonth = ref(Number(today.slice(5, 7)) - 1)

const isToday = computed(() => dateModel.value === today)

const recordDates = computed(() => new Set(records.value.map((item) => item.date)))

const shortDateLabel = computed(() => {
  const [year, month, day] = dateModel.value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const yearPart = String(year) === today.slice(0, 4) ? '' : `${year}年`
  return `${yearPart}${month}月${day}日 · 周${weekdays[date.getDay()]}`
})

const mdDisabled = computed(() => getDisabledMdTags())
const rendered = computed(() =>
  record.value ? renderMarkdown(record.value.content, { disabled: mdDisabled.value }) : ''
)
const renderedComment = computed(() =>
  record.value && record.value.comment
    ? renderMarkdown(record.value.comment, { disabled: mdDisabled.value })
    : ''
)

function load() {
  const param = typeof route.params.date === 'string' ? route.params.date : ''
  dateModel.value = /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : today
  records.value = listRecords()
  record.value = getRecordByDate(dateModel.value) || null
}

// ---- 自绘日期选择面板：今天深色 / 有记录浅色 / 无记录白色 / 当前查看圆环 ----
function openPicker() {
  if (pickerOpen.value) {
    pickerOpen.value = false
    return
  }
  const [year, month] = dateModel.value.split('-').map(Number)
  pickerYear.value = year
  pickerMonth.value = month - 1
  pickerOpen.value = true
}

function closePicker() {
  pickerOpen.value = false
}

const pickerCells = computed(() => {
  const first = new Date(pickerYear.value, pickerMonth.value, 1)
  const daysInMonth = new Date(pickerYear.value, pickerMonth.value + 1, 0).getDate()
  const list = []
  for (let i = 0; i < first.getDay(); i += 1) list.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    list.push({ day, date: formatDate(new Date(pickerYear.value, pickerMonth.value, day)) })
  }
  return list
})

function shiftMonth(delta) {
  const next = new Date(pickerYear.value, pickerMonth.value + delta, 1)
  pickerYear.value = next.getFullYear()
  pickerMonth.value = next.getMonth()
}

function pickDate(value) {
  setDate(value)
  pickerOpen.value = false
}

function setDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  if (route.params.date === value) return
  router.replace(`/day/${value}`)
}

function shift(days) {
  const [y, m, d] = dateModel.value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + days)
  setDate(formatDate(date))
}

function goToday() {
  setDate(today)
}

function editRecord() {
  if (record.value) router.push(`/edit/${record.value.id}`)
}

/** 右上角主操作：有记录去编辑，无记录去新建 */
function primaryAction() {
  if (record.value) editRecord()
  else writeRecord()
}

function writeRecord() {
  router.push({ path: '/edit', query: { date: dateModel.value } })
}

watch(dateModel, (value) => setDate(value))
onMounted(load)
onMounted(() => {
  window.addEventListener('scroll', closePicker, { passive: true })
  window.addEventListener('resize', closePicker)
})
onUnmounted(() => {
  window.removeEventListener('scroll', closePicker)
  window.removeEventListener('resize', closePicker)
})
watch(() => route.params.date, load)
watch(() => syncState.version, load)
</script>

<style scoped>
.day-card {
  border-radius: 12px;
}

.day-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.day-nav {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

/* 导航胶囊：‹ 日期 › 视觉上是一个控件 */
.day-nav__group {
  display: inline-flex;
  align-items: center;
  padding: 1px;
  border: 1px solid var(--page-border);
  border-radius: 8px;
  background: var(--page-surface);
}

.day-nav__group :deep(.el-button) {
  height: 30px;
  margin: 0;
  padding: 0 10px;
  border: none;
  background: transparent;
  box-shadow: none;
  color: var(--page-text);
}

.day-nav__group :deep(.el-button:hover) {
  background: var(--page-hover);
}

.day-date-wrap {
  position: relative;
}

.day-date-btn {
  min-width: 132px;
}

.day-date-btn__caret {
  margin-left: 4px;
  font-size: 12px;
  color: var(--page-text-secondary);
}

.picker-mask {
  position: fixed;
  inset: 0;
  z-index: 40;
}

.day-panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 41;
  width: 288px;
  padding: 12px;
  border: 1px solid var(--page-border);
  border-radius: 12px;
  background: var(--page-surface);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
}

/* 卡片默认 overflow: hidden 会裁掉悬浮面板，这里放开 */
.day-card,
.day-card :deep(.el-card__body) {
  overflow: visible;
}

.day-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.picker-title {
  font-size: 14px;
  font-weight: 600;
}

.picker-nav {
  width: 26px;
  height: 26px;
  border: 1px solid var(--page-border);
  border-radius: 8px;
  background: var(--page-surface);
  color: var(--page-text);
  cursor: pointer;
  line-height: 1;
}

.picker-weekdays,
.picker-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.picker-weekdays {
  margin-bottom: 4px;
}

.picker-weekdays span {
  text-align: center;
  font-size: 12px;
  color: var(--page-text-secondary);
}

.picker-blank {
  height: 34px;
}

/* 无记录：白色 */
.picker-cell {
  width: 100%;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--page-border);
  background: var(--page-surface);
  color: var(--page-text);
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    transform 0.15s ease;
}

/* 有记录：浅色 */
.picker-cell.has-record {
  background: var(--page-accent-soft);
  border-color: var(--page-accent-soft);
  color: var(--el-color-primary);
}

/* 今天：跟随主题主色 */
.picker-cell.is-today {
  background: var(--theme-accent);
  border-color: var(--theme-accent);
  color: #fff;
  font-weight: 600;
}

html.dark .picker-cell.is-today {
  background: color-mix(in srgb, var(--theme-accent) 85%, #fff);
  border-color: color-mix(in srgb, var(--theme-accent) 85%, #fff);
}

/* 当前查看：稍大的圆环 */
.picker-cell.is-selected {
  outline: 2px solid var(--el-color-primary-dark-2);
  outline-offset: 2px;
  transform: scale(1.06);
  z-index: 1;
}

.picker-cell:hover {
  border-color: var(--el-color-primary);
}

.day-actions {
  display: flex;
  gap: 10px;
  margin-left: auto;
}

.day-title {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 600;
  line-height: 1.35;
}

/* 评论：独立区块，与正文区分 */
.day-comment {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--page-hover);
}

.day-comment__label {
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--page-text-secondary);
  letter-spacing: 0.04em;
}

.day-comment__body {
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.day-comment__body--md {
  white-space: normal;
  line-height: 1.65;
}

.day-comment__body--md :deep(p) {
  margin: 0 0 6px;
}

.day-comment__body--md :deep(p:last-child) {
  margin-bottom: 0;
}

.day-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

/* 纯文本：保留换行 */
.day-content {
  margin: 0;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Markdown 阅读排版 */
.day-content--md {
  white-space: normal;
  line-height: 1.7;
}

.day-content--md :deep(h1),
.day-content--md :deep(h2),
.day-content--md :deep(h3),
.day-content--md :deep(h4) {
  margin: 12px 0 5px;
  line-height: 1.35;
}

.day-content--md :deep(h1:first-child),
.day-content--md :deep(h2:first-child),
.day-content--md :deep(h3:first-child),
.day-content--md :deep(h4:first-child) {
  margin-top: 0;
}

.day-content--md :deep(h1) {
  font-size: 18px;
}

.day-content--md :deep(h2) {
  font-size: 16px;
}

.day-content--md :deep(h3) {
  font-size: 15px;
}

.day-content--md :deep(p) {
  margin: 0 0 7px;
}

.day-content--md :deep(ul),
.day-content--md :deep(ol) {
  margin: 3px 0 7px;
  padding-left: 21px;
}

.day-content--md :deep(li) {
  margin: 1px 0;
}

.day-content--md :deep(blockquote) {
  margin: 7px 0;
  padding-left: 11px;
  border-left: 3px solid var(--page-border);
  color: var(--page-text-secondary);
}

.day-content--md :deep(pre) {
  margin: 7px 0;
  padding: 9px 11px;
  border-radius: 6px;
  background: var(--page-hover);
  overflow-x: auto;
}

.day-content--md :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--page-hover);
  font-size: 0.92em;
}

.day-content--md :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 8px 0;
  border-radius: 8px;
}

.day-footer {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--page-border);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

@media (max-width: 560px) {
  .day-head {
    flex-direction: column;
    align-items: stretch;
  }

  .day-nav {
    justify-content: space-between;
  }

  .day-nav__group {
    flex: 1;
  }

  .day-date-wrap {
    flex: 1;
  }

  .day-date-btn {
    width: 100%;
    min-width: 0;
  }

  .day-actions .el-button {
    flex: 1;
    margin-left: 0;
  }

  .day-title {
    font-size: 18px;
  }
}
</style>
