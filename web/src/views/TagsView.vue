<template>
  <div class="tags-view">
    <h2 class="page-title">标签</h2>
    <p class="page-sub">共 {{ tags.length }} 个标签，点击查看该标签下的记录</p>

    <el-empty v-if="tags.length === 0" description="还没有标签，编辑记录时可以添加" />

    <div v-else class="tag-grid">
      <el-card
        v-for="item in tags"
        :key="item.tag"
        class="tag-card"
        shadow="hover"
        @click="openTag(item.tag)"
      >
        <div class="tag-card__head">
          <el-tag effect="plain">{{ item.tag }}</el-tag>
          <span class="tag-card__count">{{ item.count }} 条</span>
        </div>
        <div class="tag-card__latest">最近：{{ item.latest }} · {{ item.latestTitle }}</div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { listRecords } from '../store/journal'

const router = useRouter()
const records = ref([])

onMounted(() => {
  records.value = listRecords()
})

const tags = computed(() => {
  const map = new Map()
  for (const record of records.value) {
    for (const tag of record.tags || []) {
      const current = map.get(tag) || { count: 0, latest: '', latestTitle: '' }
      current.count += 1
      if (record.date > current.latest) {
        current.latest = record.date
        current.latestTitle = record.title || '（无标题）'
      }
      map.set(tag, current)
    }
  }
  return [...map.entries()]
    .map(([tag, info]) => ({ tag, ...info }))
    .sort((a, b) => b.count - a.count || b.latest.localeCompare(a.latest))
})

function openTag(tag) {
  router.push({ path: '/all', query: { tag } })
}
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

.tag-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.tag-card {
  border-radius: 12px;
  cursor: pointer;
}

.tag-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tag-card__count {
  font-size: 13px;
  color: var(--page-text-secondary);
}

.tag-card__latest {
  margin-top: 10px;
  font-size: 12px;
  color: var(--page-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
