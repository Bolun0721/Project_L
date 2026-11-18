<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import PageHead from '@/components/PageHead.vue'
import StateTag from '@/components/StateTag.vue'
import EmptyBlock from '@/components/EmptyBlock.vue'
import { useBorrowStore } from '@/stores/borrow'
import { useUserStore } from '@/stores/user'

const borrowStore = useBorrowStore()
const user = useUserStore()

const query = reactive({ keyword: '', status: '', page: 1, pageSize: 12 })

const filters = [
  { key: '', label: '全部', countKey: 'all' },
  { key: 'borrowing', label: '在借', countKey: 'borrowing' },
  { key: 'overdue', label: '逾期', countKey: 'overdue' },
  { key: 'returned', label: '已归还', countKey: 'returned' }
]

const summary = computed(() => borrowStore.summary)
const rows = computed(() => borrowStore.list)

const dotDate = (d) => d.replaceAll('-', '.')

function load() {
  const params = { ...query }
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

onMounted(load)
watch(() => user.role, load)
</script>

<template>
  <div>
    <PageHead zh="借阅记录" en="Records" desc="按借出日期倒序的全部记录。这里只读，归还与续借在「借阅办理」里做。">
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

    <section class="ef-panel records-panel">
      <ol v-if="rows.length" class="ef-records">
        <li v-for="row in rows" :key="row.id">
          <div class="ef-record">
            <span class="ef-tag">No.{{ String(row.id).slice(-3) }}</span>
            <time class="ef-field">{{ dotDate(row.borrowDate) }}</time>
            <span class="name">
              {{ row.bookTitle }}
              <small class="reader">{{ row.readerName }}</small>
            </span>
            <span class="tail">
              <StateTag :status="row.status" />
              <span class="ef-field">应还 {{ dotDate(row.dueDate) }}</span>
              <span v-if="row.returnDate" class="ef-field">已还 {{ dotDate(row.returnDate) }}</span>
              <span v-if="row.renewCount" class="ef-field">续借 {{ row.renewCount }} 次</span>
            </span>
          </div>
        </li>
      </ol>

      <EmptyBlock v-else text="这个筛选下还没有记录。借出图书后，记录会按日期出现在这里。" />

      <div class="pager-wrap">
        <span class="pager-meta">共 {{ borrowStore.total }} 条 · 第 {{ query.page }} 页</span>
        <el-pagination
          v-model:current-page="query.page"
          :page-size="query.pageSize"
          :total="borrowStore.total"
          layout="prev, pager, next"
          @change="load"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.chip-strip {
  margin-bottom: 1rem;
}
.records-panel {
  padding-bottom: 1.15rem;
}
.name {
  display: flex;
  align-items: baseline;
  gap: 0.7rem;
  min-width: 0;
}
.name .reader {
  color: var(--ef-ink-2);
  font-size: 12px;
  white-space: nowrap;
}
.tail {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}
</style>
