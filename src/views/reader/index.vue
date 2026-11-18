<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import PageHead from '@/components/PageHead.vue'
import StateTag from '@/components/StateTag.vue'
import EmptyBlock from '@/components/EmptyBlock.vue'
import { getReaders, addReader, updateReader } from '@/api/reader'
import { useMediaQuery } from '@/composables/useMediaQuery'

const narrow = useMediaQuery('(max-width: 720px)')
const loading = ref(false)
const rows = ref([])
const keyword = ref('')
const statusFilter = ref('')
const dialogOpen = ref(false)
const editing = ref(null)
const busy = ref(false)
const formRef = ref(null)
const toggling = ref(0)

const form = reactive({ realName: '', username: '', phone: '', maxBorrow: 5, role: 'reader' })

const rules = {
  realName: [{ required: true, message: '请填写姓名', trigger: 'blur' }],
  username: [{ required: true, message: '请填写账号', trigger: 'blur' }]
}

const title = computed(() => (editing.value ? '编辑读者' : '新增读者'))

const statusOptions = [
  { key: '', label: '全部' },
  { key: '1', label: '启用' },
  { key: '0', label: '停用' }
]

const filtered = computed(() =>
  rows.value.filter((r) => {
    if (statusFilter.value !== '' && String(r.status) !== statusFilter.value) return false
    if (keyword.value && !r.realName.includes(keyword.value) && !r.username.includes(keyword.value)) return false
    return true
  })
)

const activeCount = computed(() => rows.value.filter((r) => r.status === 1).length)
const holdingCount = computed(() => rows.value.reduce((s, r) => s + r.holding, 0))

async function load() {
  loading.value = true
  try {
    rows.value = await getReaders({})
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { realName: '', username: '', phone: '', maxBorrow: 5, role: 'reader' })
  dialogOpen.value = true
}

function openEdit(row) {
  editing.value = row
  Object.assign(form, {
    realName: row.realName,
    username: row.username,
    phone: row.phone,
    maxBorrow: row.maxBorrow,
    role: row.role
  })
  dialogOpen.value = true
}

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  busy.value = true
  try {
    if (editing.value) {
      await updateReader(editing.value.id, { ...form })
      ElMessage.success('读者信息已更新')
    } else {
      await addReader({ ...form })
      ElMessage.success('读者已建档')
    }
    dialogOpen.value = false
    await load()
  } catch {
    /* 提示由拦截器给出 */
  } finally {
    busy.value = false
  }
}

async function toggleStatus(row, next) {
  toggling.value = row.id
  try {
    await updateReader(row.id, { status: next ? 1 : 0 })
    ElMessage.success(next ? '已启用' : '已停用')
    await load()
  } catch {
    /* 有未归还图书时会被拒绝，列表保持原状 */
  } finally {
    toggling.value = 0
  }
}

onMounted(load)
</script>

<template>
  <div>
    <PageHead
      zh="读者"
      en="Readers"
      :desc="`${activeCount} 位在用读者，当前共借出 ${holdingCount} 册。停用前需先收回该书全部在借图书。`"
    >
      <button class="ef-btn go" type="button" @click="openCreate">新增读者</button>
    </PageHead>

    <form class="filter-bar" @submit.prevent>
      <span class="ef-eyebrow slash">Filter</span>
      <label class="ef-search grow" aria-label="姓名或账号">
        <input v-model="keyword" type="search" placeholder="姓名 / 账号" />
      </label>
      <div class="chip-row">
        <button
          v-for="opt in statusOptions"
          :key="opt.key"
          class="ef-chip"
          type="button"
          :aria-pressed="statusFilter === opt.key"
          @click="statusFilter = opt.key"
        >
          {{ opt.label }}
        </button>
      </div>
    </form>

    <section class="ef-panel">
      <div v-if="filtered.length" class="table-scroll">
        <el-table v-loading="loading" :data="filtered" style="width: 100%">
        <el-table-column v-if="!narrow" width="72" label="编号">
          <template #default="{ $index }">
            <span class="ef-field">{{ String($index + 1).padStart(2, '0') }}</span>
          </template>
        </el-table-column>
        <el-table-column min-width="200" label="姓名 / 账号">
          <template #default="{ row }">
            <div class="cell-book">
              <b>{{ row.realName }}</b>
              <small>{{ row.username }} │ {{ row.phone || '未留电话' }}</small>
            </div>
          </template>
        </el-table-column>
        <el-table-column width="100" label="角色">
          <template #default="{ row }">
            <span class="ef-kv"><span>ROLE</span><span>{{ row.role === 'admin' ? '馆员' : '读者' }}</span></span>
          </template>
        </el-table-column>
        <el-table-column width="120" label="在借 / 额度" align="right">
          <template #default="{ row }">
            <span class="cell-stock">
              {{ row.holding }}
              <small>/ {{ row.maxBorrow }}</small>
            </span>
          </template>
        </el-table-column>
        <el-table-column v-if="!narrow" width="96" label="累计借阅" align="right">
          <template #default="{ row }">
            <span class="tabular">{{ row.total }} 次</span>
          </template>
        </el-table-column>
        <el-table-column v-if="!narrow" width="96" label="逾期" align="right">
          <template #default="{ row }">
            <span v-if="row.overdue" class="overdue-count">{{ row.overdue }}</span>
            <span v-else class="ef-field">—</span>
          </template>
        </el-table-column>
        <el-table-column width="90" label="状态">
          <template #default="{ row }">
            <StateTag :status="row.status === 1 ? 'active' : 'disabled'" />
          </template>
        </el-table-column>
        <el-table-column width="180" label="操作" align="right">
          <template #default="{ row }">
            <div class="row-acts">
              <button class="ef-btn small tight" type="button" @click="openEdit(row)">编辑</button>
              <span v-if="row.role === 'admin'" class="ef-field">—</span>
              <button
                v-else
                class="ef-btn small tight"
                type="button"
                :disabled="toggling === row.id"
                @click="toggleStatus(row, row.status !== 1)"
              >
                {{ row.status === 1 ? '停用' : '启用' }}
              </button>
            </div>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <EmptyBlock v-else text="没有符合条件的读者。换个关键词，或者新增一位读者建档。" />

      <p v-if="loading" class="ef-field">读取中……</p>
    </section>

    <el-dialog v-model="dialogOpen" :title="title" width="440px" append-to-body>
      <p class="ef-eyebrow slash dlg-eyebrow">Reader</p>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="姓名" prop="realName">
          <el-input v-model="form.realName" maxlength="20" placeholder="真实姓名" />
        </el-form-item>
        <el-form-item label="账号" prop="username">
          <el-input v-model="form.username" maxlength="20" placeholder="登录用账号" :disabled="Boolean(editing)" />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="电话">
            <el-input v-model="form.phone" maxlength="20" />
          </el-form-item>
          <el-form-item label="可借额度">
            <el-input-number v-model="form.maxBorrow" :min="1" :max="20" style="width: 100%" />
          </el-form-item>
        </div>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width: 100%">
            <el-option label="读者" value="reader" />
            <el-option label="馆员" value="admin" />
          </el-select>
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
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 1rem;
}
.overdue-count {
  font-weight: 700;
  background: var(--ef-signal);
  color: var(--ef-on-signal);
  padding: 0 0.35em;
}
</style>
