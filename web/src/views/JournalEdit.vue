<template>
  <el-card class="edit-card" shadow="never">
    <h2 class="edit-title">{{ form.id ? '编辑记录' : '新建记录' }}</h2>

    <el-form label-position="top">
      <el-form-item label="日期">
        <el-date-picker
          v-model="form.date"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择日期"
          class="full"
        />
      </el-form-item>

      <el-form-item label="标题">
        <el-input
          v-model="form.title"
          placeholder="给今天的记录起个标题（可留空）"
          clearable
          maxlength="80"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="标签">
        <div class="tag-editor">
          <el-input
            v-model="tagInput"
            placeholder="输入标签后回车添加"
            clearable
            @keyup.enter="addTag"
          />
          <div v-if="form.tags.length" class="tag-list">
            <el-tag
              v-for="(tag, index) in form.tags"
              :key="tag + index"
              closable
              @close="removeTag(index)"
            >
              {{ tag }}
            </el-tag>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="正文">
        <el-input
          v-model="form.content"
          type="textarea"
          :rows="12"
          placeholder="今天发生了什么、做了什么、想了些什么……"
        />
      </el-form-item>
    </el-form>

    <div class="edit-actions">
      <el-button @click="$router.push('/')">返回列表</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </div>
  </el-card>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getRecord, getRecordByDate, upsertAndSync } from '../store/journal'
import { todayString } from '../utils/date'

const route = useRoute()
const router = useRouter()

const recordId = computed(() => route.params.id || null)
const tagInput = ref('')

const form = reactive({
  id: recordId.value,
  date: todayString(),
  title: '',
  content: '',
  tags: [],
})

if (recordId.value) {
  const existing = getRecord(recordId.value)
  if (existing) {
    form.date = existing.date
    form.title = existing.title
    form.content = existing.content
    form.tags = [...existing.tags]
  } else {
    ElMessage.warning('未找到该记录，将作为新记录创建')
  }
} else {
  // 一天一篇：从日历指定日期或今天进入时，若该日期已有记录则直接载入编辑
  const queryDate =
    typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date)
      ? route.query.date
      : todayString()
  const existing = getRecordByDate(queryDate)
  if (existing) {
    form.id = existing.id
    form.date = existing.date
    form.title = existing.title
    form.content = existing.content
    form.tags = [...existing.tags]
  } else {
    form.date = queryDate
  }
}

function addTag() {
  const tag = tagInput.value.trim()
  if (!tag) return
  if (!form.tags.includes(tag)) {
    form.tags.push(tag)
  }
  tagInput.value = ''
}

function removeTag(index) {
  form.tags.splice(index, 1)
}

async function save() {
  if (!form.date) {
    ElMessage.warning('请先选择日期')
    return
  }
  if (!form.title.trim() && !form.content.trim()) {
    ElMessage.warning('标题和正文不能都为空')
    return
  }
  const result = await upsertAndSync(form)
  if (!result.saved) {
    ElMessage.error(result.error?.message || '保存失败')
    return
  }
  ElMessage.success(
    result.synced ? '已保存并同步到服务器' : '已保存到本地（服务器不可用，稍后自动同步）'
  )
  router.push('/')
}
</script>

<style scoped>
.edit-card {
  border-radius: 12px;
}

.edit-title {
  margin: 4px 0 20px;
  font-size: 20px;
}

.full {
  width: 100%;
}

.tag-editor {
  width: 100%;
}

.tag-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
</style>
