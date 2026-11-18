<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHead from '@/components/PageHead.vue'
import EmptyBlock from '@/components/EmptyBlock.vue'
import { getCategories, addCategory, updateCategory, deleteCategory } from '@/api/category'

const loading = ref(false)
const rows = ref([])
const dialogOpen = ref(false)
const editing = ref(null)
const busy = ref(false)
const formRef = ref(null)

const form = reactive({ name: '', code: '', sort: 1 })

const rules = {
  name: [{ required: true, message: '请填写分类名称', trigger: 'blur' }]
}

const title = computed(() => (editing.value ? '编辑分类' : '新增分类'))

async function load() {
  loading.value = true
  try {
    rows.value = await getCategories()
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', code: '', sort: rows.value.length + 1 })
  dialogOpen.value = true
}

function openEdit(row) {
  editing.value = row
  Object.assign(form, { name: row.name, code: row.code, sort: row.sort })
  dialogOpen.value = true
}

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  busy.value = true
  try {
    if (editing.value) {
      await updateCategory(editing.value.id, { ...form })
      ElMessage.success('分类已更新')
    } else {
      await addCategory({ ...form })
      ElMessage.success('分类已新增')
    }
    dialogOpen.value = false
    await load()
  } catch {
    /* 重名等错误由拦截器提示 */
  } finally {
    busy.value = false
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`删除「${row.name}」后不可恢复。`, '删除这个分类？', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch {
    return
  }
  try {
    await deleteCategory(row.id)
    ElMessage.success('分类已删除')
    await load()
  } catch {
    /* 分类下还有图书时会被拒绝 */
  }
}

onMounted(load)
</script>

<template>
  <div>
    <PageHead zh="分类" en="Categories" desc="分类决定图书在检索与统计里的归组，调整后图书会自动跟随新名称。">
      <button class="ef-btn go" type="button" @click="openCreate">新增分类</button>
    </PageHead>

    <section class="ef-panel">
      <ul v-if="rows.length" class="ef-rows">
        <li v-for="row in rows" :key="row.id">
          <div>
            <div>
              {{ row.name }}
              <span class="ef-field code">{{ row.code }}</span>
            </div>
            <div class="meta">
              <span>{{ row.kinds }} 种图书</span>
              <span>{{ row.total }} 册</span>
              <span>排序 {{ row.sort }}</span>
            </div>
          </div>
          <div class="acts">
            <span class="ef-tag">No.{{ String(row.sort).padStart(2, '0') }}</span>
            <button class="ef-btn small" type="button" @click="openEdit(row)">编辑</button>
            <button class="ef-btn small danger" type="button" @click="remove(row)">删除</button>
          </div>
        </li>
      </ul>

      <EmptyBlock v-else text="还没有分类。先建一个分类，图书才有地方归组。" />

      <p v-if="loading" class="ef-field">读取中……</p>
    </section>

    <el-dialog v-model="dialogOpen" :title="title" width="420px" append-to-body>
      <p class="ef-eyebrow slash dlg-eyebrow">Category</p>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" maxlength="12" placeholder="例如：计算机" />
        </el-form-item>
        <el-form-item label="分类代号">
          <el-input v-model="form.code" maxlength="8" placeholder="例如：JSJ" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="1" :max="99" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <button class="ef-btn" type="button" @click="dialogOpen = false">取消</button>
        <button class="ef-btn go" type="button" :disabled="busy" :aria-busy="busy" @click="submit">
          {{ busy ? '保存中' : '保存' }}
        </button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.dlg-eyebrow {
  margin: 0 0 0.35rem;
}
.code {
  margin-left: 0.4rem;
}
</style>
