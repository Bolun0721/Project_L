<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHead from '@/components/PageHead.vue'
import StateTag from '@/components/StateTag.vue'
import BookFormDialog from '@/components/BookFormDialog.vue'
import EmptyBlock from '@/components/EmptyBlock.vue'
import { useBookStore } from '@/stores/book'
import { useUserStore } from '@/stores/user'
import { useMediaQuery } from '@/composables/useMediaQuery'

const bookStore = useBookStore()
const user = useUserStore()
const narrow = useMediaQuery('(max-width: 720px)')

const query = reactive({ title: '', author: '', categoryId: null, status: '', stock: '', page: 1, pageSize: 10 })

const dialogOpen = ref(false)
const editing = ref(null)
const stockFilter = ref('all')

const statusOptions = [
  { key: 'all', label: '全部', value: '' },
  { key: 'available', label: '可借', value: 'available' },
  { key: 'out', label: '已借完', value: 'out' }
]

const list = computed(() => bookStore.list)
const total = computed(() => bookStore.total)

function load() {
  bookStore.fetchList({ ...query, categoryId: query.categoryId || '' })
}

function resetPage() {
  query.page = 1
  load()
}

function setStock(key) {
  stockFilter.value = key
  query.stock = key === 'all' ? '' : key
  query.page = 1
  load()
}

function openCreate() {
  editing.value = null
  dialogOpen.value = true
}

function openEdit(row) {
  editing.value = { ...row }
  dialogOpen.value = true
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(
      `《${row.title}》将被永久删除，该书的历史借阅记录会保留。`,
      '删除这本书？',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  try {
    await bookStore.remove(row.id)
    ElMessage.success('已删除')
    if (list.value.length === 1 && query.page > 1) query.page -= 1
    load()
  } catch {
    /* 有未归还记录等错误由拦截器提示 */
  }
}

const rowNo = (index) => String((query.page - 1) * query.pageSize + index + 1).padStart(3, '0')

onMounted(async () => {
  await bookStore.fetchCategories()
  load()
})
</script>

<template>
  <div>
    <PageHead zh="图书" en="Books" :desc="`在架 ${total} 种，按书名、作者或分类查找。借还与库存由数据层统一校验。`">
      <button v-if="user.isAdmin" class="ef-btn go" type="button" @click="openCreate">新增图书</button>
    </PageHead>

    <form class="filter-bar" @submit.prevent="resetPage">
      <span class="ef-eyebrow slash">Filter</span>
      <label class="ef-search grow" aria-label="书名或 ISBN">
        <input v-model="query.title" type="search" placeholder="书名 / ISBN" />
      </label>
      <label class="ef-search grow" aria-label="作者">
        <input v-model="query.author" type="search" placeholder="作者" />
      </label>
      <el-select v-model="query.categoryId" clearable placeholder="全部分类" style="width: 150px">
        <el-option v-for="c in bookStore.categories" :key="c.id" :label="c.name" :value="c.id" />
      </el-select>
      <div class="chip-row">
        <button
          v-for="opt in statusOptions"
          :key="opt.key"
          class="ef-chip"
          type="button"
          :aria-pressed="stockFilter === opt.key"
          @click="setStock(opt.key)"
        >
          {{ opt.label }}
        </button>
      </div>
      <button class="ef-btn small" type="submit">查询</button>
    </form>

    <section class="ef-panel">
      <div v-if="list.length" class="table-scroll">
        <el-table v-loading="bookStore.loading" :data="list" style="width: 100%">
        <el-table-column v-if="!narrow" width="76" label="编号">
          <template #default="{ $index }">
            <span class="ef-field">{{ rowNo($index) }}</span>
          </template>
        </el-table-column>
        <el-table-column :min-width="narrow ? 160 : 240" label="书名 / 作者">
          <template #default="{ row }">
            <div class="cell-book">
              <b>{{ row.title }}</b>
              <small>{{ row.author }} │ {{ row.isbn || '无 ISBN' }}</small>
            </div>
          </template>
        </el-table-column>
        <el-table-column width="104" label="分类">
          <template #default="{ row }">
            <span class="category-cell">{{ row.categoryName }}</span>
          </template>
        </el-table-column>
        <el-table-column width="112" label="可借 / 馆藏" align="right">
          <template #default="{ row }">
            <span class="cell-stock">
              {{ row.available }}
              <small>/ {{ row.total }}</small>
            </span>
          </template>
        </el-table-column>
        <el-table-column v-if="!narrow" width="100" label="定价" align="right">
          <template #default="{ row }">
            <span class="tabular">{{ row.price ? `¥${row.price.toFixed(2)}` : '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column width="104" label="状态">
          <template #default="{ row }">
            <StateTag :status="row.status === 0 ? 'off' : row.available > 0 ? 'available' : 'out'" />
          </template>
        </el-table-column>
        <el-table-column v-if="user.isAdmin" width="132" label="操作" align="right">
          <template #default="{ row }">
            <div class="row-acts">
              <button class="ef-btn small tight" type="button" @click="openEdit(row)">编辑</button>
              <button class="ef-btn small tight danger" type="button" @click="remove(row)">删除</button>
            </div>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <EmptyBlock
        v-else
        text="没有符合条件的图书。换一个关键词，或者新增一本入库。"
      >
        <button v-if="user.isAdmin" class="ef-btn go" type="button" @click="openCreate">新增图书</button>
      </EmptyBlock>

      <div class="pager-wrap">
        <span class="pager-meta">共 {{ total }} 条 · 每页 {{ query.pageSize }}</span>
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="sizes, prev, pager, next"
          background
          @change="load"
        />
      </div>
    </section>

    <BookFormDialog
      v-model="dialogOpen"
      :book="editing"
      :categories="bookStore.categories"
      @saved="load"
    />
  </div>
</template>

<style scoped>
.filter-bar .ef-search {
  min-width: 12rem;
}
.category-cell {
  font-weight: 600;
}
</style>
