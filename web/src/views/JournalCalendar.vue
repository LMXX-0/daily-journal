<template>
  <div class="calendar-page">
    <el-card class="calendar-card" shadow="never">
      <div class="calendar-head">
        <div class="month-nav">
          <el-button circle aria-label="上个月" @click="prevMonth">‹</el-button>
          <span class="month-title">{{ year }} 年 {{ month + 1 }} 月</span>
          <el-button circle aria-label="下个月" @click="nextMonth">›</el-button>
        </div>
        <div class="calendar-actions">
          <el-button @click="goToday">今天</el-button>
          <el-button type="primary" @click="$router.push('/edit')">写今日记录</el-button>
        </div>
      </div>

      <div class="stats">
        <span
          >总记录 <strong>{{ records.length }}</strong> 条</span
        >
        <span
          >本月 <strong>{{ monthCount }}</strong> 条</span
        >
        <span
          >连续记录 <strong>{{ streak }}</strong> 天</span
        >
      </div>

      <div class="weekday-row">
        <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
      </div>

      <div class="day-grid">
        <button
          v-for="(cell, index) in cells"
          :key="index"
          type="button"
          class="day-cell"
          :class="{
            'is-blank': !cell,
            'is-today': cell && cell.date === today,
            'has-record': cell && recordByDate.has(cell.date),
          }"
          :disabled="!cell"
          @click="onDayClick(cell)"
        >
          <span v-if="cell" class="day-number">{{ cell.day }}</span>
          <span v-if="cell && recordByDate.has(cell.date)" class="day-dot" />
        </button>
      </div>

      <p class="calendar-hint">点击有记录的日期可编辑；点击空白日期可新建当天记录。</p>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { listRecords } from '../store/journal'
import { syncState } from '../store/sync'
import { formatDate, todayString } from '../utils/date'

const router = useRouter()
const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const today = todayString()

const now = new Date()
const year = ref(now.getFullYear())
const month = ref(now.getMonth()) // 0-11
const records = ref([])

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

const cells = computed(() => {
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

const monthCount = computed(() => {
  const prefix = `${year.value}-${String(month.value + 1).padStart(2, '0')}`
  return records.value.filter((record) => record.date.startsWith(prefix)).length
})

// 从今天（若今天未记录则从昨天）向前数连续有记录的天数
const streak = computed(() => {
  const dates = new Set(records.value.map((record) => record.date))
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!dates.has(formatDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let count = 0
  while (dates.has(formatDate(cursor))) {
    count += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
})

function prevMonth() {
  if (month.value === 0) {
    month.value = 11
    year.value -= 1
  } else {
    month.value -= 1
  }
}

function nextMonth() {
  if (month.value === 11) {
    month.value = 0
    year.value += 1
  } else {
    month.value += 1
  }
}

function goToday() {
  year.value = now.getFullYear()
  month.value = now.getMonth()
}

function onDayClick(cell) {
  if (!cell) return
  const existing = recordByDate.value.get(cell.date)
  if (existing) {
    router.push(`/edit/${existing.id}`)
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

.day-cell:hover:not(:disabled) {
  border-color: #c0c4cc;
}

.day-cell.is-blank {
  border: none;
  background: transparent;
  cursor: default;
}

.day-cell.is-today {
  outline: 2px solid #409eff;
  outline-offset: -2px;
}

.day-cell.has-record {
  border-color: #409eff;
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
  background: #409eff;
}

.calendar-hint {
  margin: 14px 0 0;
  color: var(--page-text-secondary);
  font-size: 13px;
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
  }

  .calendar-actions .el-button {
    flex: 1;
    margin-left: 0;
  }

  .stats {
    gap: 12px;
    font-size: 13px;
  }
}
</style>
