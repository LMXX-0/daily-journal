<template>
  <div class="stats-view">
    <h2 class="page-title">统计</h2>
    <p class="page-sub">基于本机已同步记录的实时统计</p>

    <el-empty v-if="records.length === 0" description="还没有记录，写下第一天再来看看" />

    <template v-else>
      <div class="stat-cards">
        <div v-for="card in cards" :key="card.label" class="stat-card">
          <div class="stat-card__value">{{ card.value }}</div>
          <div class="stat-card__label">{{ card.label }}</div>
        </div>
      </div>

      <el-card class="stats-card">
        <template #header>
          <div class="card-header">
            <span>打卡热力图</span>
            <span class="card-header__hint">最近 17 周</span>
          </div>
        </template>
        <div class="heatmap-wrap">
          <div class="heatmap">
            <span
              v-for="(day, index) in heatmapDays"
              :key="index"
              class="heatmap__cell"
              :class="`is-level-${day.level}`"
              :title="day.title"
            />
          </div>
          <div class="heatmap-legend">
            <span>少</span>
            <span
              v-for="level in [0, 1, 2, 3, 4]"
              :key="level"
              class="heatmap__cell"
              :class="`is-level-${level}`"
            />
            <span>多</span>
          </div>
        </div>
      </el-card>

      <div class="stats-grid">
        <el-card class="stats-card">
          <template #header>标签分布</template>
          <el-empty v-if="tagStats.length === 0" description="暂无标签" :image-size="60" />
          <div v-else class="bar-list">
            <div v-for="item in tagStats" :key="item.tag" class="bar-item">
              <span class="bar-item__label">{{ item.tag }}</span>
              <div class="bar-item__track">
                <div
                  class="bar-item__fill"
                  :style="{ width: `${(item.count / maxTagCount) * 100}%` }"
                />
              </div>
              <span class="bar-item__count">{{ item.count }}</span>
            </div>
          </div>
        </el-card>

        <el-card class="stats-card">
          <template #header>记录习惯（按星期）</template>
          <div class="bar-list">
            <div v-for="item in weekdayStats" :key="item.label" class="bar-item">
              <span class="bar-item__label">{{ item.label }}</span>
              <div class="bar-item__track">
                <div
                  class="bar-item__fill"
                  :style="{ width: `${(item.count / maxWeekday) * 100}%` }"
                />
              </div>
              <span class="bar-item__count">{{ item.count }}</span>
            </div>
          </div>
        </el-card>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { listRecords } from '../store/journal'
import { dataVersion } from '../store/backup'
import { syncState } from '../store/sync'

const records = ref([])

function load() {
  records.value = listRecords()
}

onMounted(load)
watch(() => syncState.version, load)
watch(dataVersion, load)

const pad = (n) => String(n).padStart(2, '0')
const fmt = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

const byDate = computed(() => {
  const map = new Map()
  for (const record of records.value) map.set(record.date, record)
  return map
})

function charsOf(record) {
  return String(record?.content || '').replace(/\s/g, '').length
}

const totalWords = computed(() => records.value.reduce((sum, record) => sum + charsOf(record), 0))

const monthCount = computed(() => {
  const prefix = fmt(new Date()).slice(0, 7)
  return records.value.filter((record) => String(record.date).startsWith(prefix)).length
})

const currentStreak = computed(() => {
  let cursor = new Date()
  if (!byDate.value.has(fmt(cursor))) cursor = addDays(cursor, -1)
  let streak = 0
  while (byDate.value.has(fmt(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
})

const longestStreak = computed(() => {
  const dates = [...byDate.value.keys()].sort()
  let longest = 0
  let streak = 0
  let prev = null
  for (const key of dates) {
    const date = new Date(`${key}T00:00:00`)
    if (prev && Math.round((date - prev) / 86400000) === 1) streak += 1
    else streak = 1
    longest = Math.max(longest, streak)
    prev = date
  }
  return longest
})

const cards = computed(() => [
  { label: '总记录', value: records.value.length },
  { label: '总字数', value: totalWords.value.toLocaleString() },
  { label: '本月记录', value: monthCount.value },
  { label: '当前连续', value: `${currentStreak.value} 天` },
  { label: '最长连续', value: `${longestStreak.value} 天` },
])

function levelOf(chars, exists) {
  if (!exists) return 0
  if (chars < 200) return 1
  if (chars < 500) return 2
  if (chars < 1000) return 3
  return 4
}

const heatmapDays = computed(() => {
  const days = []
  const today = new Date()
  const start = addDays(today, -118)
  const lead = (start.getDay() + 6) % 7
  for (let i = 0; i < lead; i += 1) {
    days.push({ level: 'blank', title: '' })
  }
  for (let i = 0; i < 119; i += 1) {
    const date = addDays(start, i)
    const key = fmt(date)
    const record = byDate.value.get(key)
    const chars = charsOf(record)
    days.push({
      level: levelOf(chars, Boolean(record)),
      title: record ? `${key} · ${chars} 字` : key,
    })
  }
  return days
})

const tagStats = computed(() => {
  const map = new Map()
  for (const record of records.value) {
    for (const tag of record.tags || []) map.set(tag, (map.get(tag) || 0) + 1)
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
})

const maxTagCount = computed(() => Math.max(1, ...tagStats.value.map((item) => item.count)))

const weekdayStats = computed(() => {
  const labels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const counts = new Array(7).fill(0)
  for (const record of records.value) {
    const date = new Date(`${record.date}T00:00:00`)
    if (Number.isNaN(date.getTime())) continue
    counts[(date.getDay() + 6) % 7] += 1
  }
  return labels.map((label, index) => ({ label, count: counts[index] }))
})

const maxWeekday = computed(() => Math.max(1, ...weekdayStats.value.map((item) => item.count)))
</script>

<style scoped>
.page-title {
  margin: 0 0 4px;
  font-size: 20px;
}

.page-sub {
  margin: 0 0 18px;
  color: var(--page-text-secondary);
  font-size: 13px;
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.stat-card {
  background: var(--page-surface);
  border: 1px solid var(--page-border);
  border-radius: 12px;
  padding: 16px 18px;
}

.stat-card__value {
  font-size: 24px;
  font-weight: 700;
}

.stat-card__label {
  margin-top: 4px;
  font-size: 13px;
  color: var(--page-text-secondary);
}

.stats-card {
  margin-bottom: 16px;
  border-radius: 12px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-header__hint {
  font-size: 12px;
  color: var(--page-text-secondary);
  font-weight: normal;
}

.heatmap-wrap {
  overflow-x: auto;
  padding-bottom: 4px;
}

.heatmap {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, 13px);
  gap: 3px;
  width: max-content;
}

.heatmap__cell {
  width: 13px;
  height: 13px;
  border-radius: 3px;
  background: var(--page-hover);
}

.heatmap__cell.is-level-blank {
  background: transparent;
}

.heatmap__cell.is-level-1 {
  background: color-mix(in srgb, var(--theme-accent) 25%, transparent);
}

.heatmap__cell.is-level-2 {
  background: color-mix(in srgb, var(--theme-accent) 45%, transparent);
}

.heatmap__cell.is-level-3 {
  background: color-mix(in srgb, var(--theme-accent) 70%, transparent);
}

.heatmap__cell.is-level-4 {
  background: var(--theme-accent);
}

.heatmap-legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--page-text-secondary);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.bar-item__label {
  width: 72px;
  flex-shrink: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-item__track {
  flex: 1;
  height: 8px;
  border-radius: 999px;
  background: var(--page-hover);
  overflow: hidden;
}

.bar-item__fill {
  height: 100%;
  border-radius: 999px;
  background: var(--theme-accent);
}

.bar-item__count {
  width: 32px;
  text-align: right;
  flex-shrink: 0;
  color: var(--page-text-secondary);
}

@media (max-width: 760px) {
  .stat-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
