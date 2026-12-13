<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import PageHead from '@/components/PageHead.vue'
import StateTag from '@/components/StateTag.vue'
import EmptyBlock from '@/components/EmptyBlock.vue'
import BorrowDialog from '@/components/BorrowDialog.vue'
import { useBorrowStore } from '@/stores/borrow'
import { useUserStore } from '@/stores/user'
import { useMediaQuery } from '@/composables/useMediaQuery'

const borrowStore = useBorrowStore()
const user = useUserStore()
const narrow = useMediaQuery('(max-width: 720px)')

const query = reactive({ keyword: '', status: '', page: 1, pageSize: 10 })
const borrowOpen = ref(false)
const acting = ref(0)

const filters = [
  { key: '', label: '全部', countKey: 'all' },
  { key: 'borrowing', label: '在借', countKey: 'borrowing' },
  { key: 'overdue', label: '逾期', countKey: 'overdue' },
  { key: 'returned', label: '已归还', countKey: 'returned' }
]

const summary = computed(() => borrowStore.summary)

function load() {
  const params = { ...query, status: query.status }
  // 读者只能看到自己的借阅
  if (!user.isAdmin && user.userInfo.readerId) params.readerId = user.userInfo.readerId
  borrowStore.fetchList(params)
}

function setStatus(key) {
  query.status = key
  query.page = 1
  load()
}

function resetPage() {
  query.page = 1
  load()
}

async function giveBack(row) {
  acting.value = row.id
  try {
    await borrowStore.giveBack(row.id)
    ElMessage.success(`《${row.bookTitle}》已归还`)
    load()
  } finally {
    acting.value = 0
  }
}

async function renew(row) {
  acting.value = row.id
  try {
    await borrowStore.renew(row.id)
    ElMessage.success('已续借 30 天')
    load()
  } finally {
    acting.value = 0
  }
}

const daysLeft = (row) => {
  const [y, m, d] = row.dueDate.split('-').map(Number)
  const due = Date.UTC(y, m - 1, d)
  const now = new Date()
  const base = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((due - base) / 86400000)
}

const canReturn = (row) => row.status !== 'returned'
const canRenew = (row) => row.status === 'borrowing' && row.renewCount < 1

// 读者进来就是自助模式：借阅人固定为本人
const selfReader = computed(() =>
  user.isAdmin || !user.userInfo.readerId
    ? null
    : {
        id: user.userInfo.readerId,
        realName: user.userInfo.realName,
        maxBorrow: user.userInfo.maxBorrow
      }
)

onMounted(load)
watch(() => user.role, load)
</script>

<template>
  <div>
    <PageHead zh="借阅办理" en="Lending" desc="借出、归还、续借都在这一页完成。库存与额度由数据层校验，逾期当天自动标红。">
      <button class="ef-btn go" type="button" @click="borrowOpen = true">
        {{ selfReader ? '自助借书' : '办理借书' }}
      </button>
      <button class="ef-btn" type="button" :disabled="borrowStore.loading" @click="load">刷新</button>
    </PageHead>

    <div class="chip-row chip-strip">
      <button
        v-for="f in filters"
        :key="f.key"
        class="ef-chip"
        type="button"
        :aria-pressed="query.status === f.key"
        @click="setStatus(f.key)"
      >
        {{ f.label }}
        <span class="n">{{ summary[f.countKey] }}</span>
      </button>
    </div>

    <form class="filter-bar" @submit.prevent="resetPage">
      <span class="ef-eyebrow slash">Search</span>
      <label class="ef-search grow" aria-label="书名或读者">
        <input v-model="query.keyword" type="search" placeholder="书名 / 读者" />
      </label>
      <button class="ef-btn small" type="submit">查询</button>
    </form>

    <section class="ef-panel">
      <div v-if="borrowStore.list.length" class="table-scroll">
        <el-table v-loading="borrowStore.loading" :data="borrowStore.list" style="width: 100%">
        <el-table-column width="88" label="记录号">
          <template #default="{ row }">
            <span class="ef-tag">No.{{ String(row.id).slice(-3) }}</span>
          </template>
        </el-table-column>
        <el-table-column min-width="220" label="图书">
          <template #default="{ row }">
            <div class="cell-book">
              <b>{{ row.bookTitle }}</b>
              <small>{{ row.readerName }}</small>
            </div>
          </template>
        </el-table-column>
        <el-table-column v-if="!narrow" width="112" label="借出日">
          <template #default="{ row }">
            <span class="ef-field">{{ row.borrowDate }}</span>
          </template>
        </el-table-column>
        <el-table-column width="112" label="应还日">
          <template #default="{ row }">
            <span class="ef-field">{{ row.dueDate }}</span>
          </template>
        </el-table-column>
        <el-table-column width="96" label="剩余" align="right">
          <template #default="{ row }">
            <span v-if="row.status === 'returned'" class="ef-field">—</span>
            <span v-else class="tabular" :class="{ late: daysLeft(row) < 0 }">
              {{ daysLeft(row) < 0 ? `逾期 ${-daysLeft(row)} 天` : `${daysLeft(row)} 天` }}
            </span>
          </template>
        </el-table-column>
        <el-table-column width="100" label="状态">
          <template #default="{ row }">
            <StateTag :status="row.status" />
          </template>
        </el-table-column>
        <el-table-column width="150" label="操作" align="right">
          <template #default="{ row }">
            <div class="row-acts">
              <button
                class="ef-btn small tight go"
                type="button"
                :disabled="!canReturn(row) || acting === row.id"
                @click="giveBack(row)"
              >
                归还
              </button>
              <button
                class="ef-btn small tight"
                type="button"
                :disabled="!canRenew(row) || acting === row.id"
                @click="renew(row)"
              >
                续借
              </button>
            </div>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <EmptyBlock
        v-else
        :text="
          query.status
            ? '这个状态下没有记录。换个筛选，或者去办理一笔借书。'
            : '还没有借阅记录。办理第一笔借书后，记录会按借出日期列在这里。'
        "
      />

      <div class="pager-wrap">
        <span class="pager-meta">共 {{ borrowStore.total }} 条记录</span>
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="borrowStore.total"
          :page-sizes="[10, 20, 50]"
          layout="sizes, prev, pager, next"
          @change="load"
        />
      </div>
    </section>

    <BorrowDialog v-model="borrowOpen" :self-reader="selfReader" @saved="load" />
  </div>
</template>

<style scoped>
.chip-strip {
  margin-bottom: 1rem;
}
.late {
  font-weight: 700;
}
</style>
