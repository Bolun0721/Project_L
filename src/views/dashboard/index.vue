<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHead from '@/components/PageHead.vue'
import TrendBars from '@/components/TrendBars.vue'
import StateTag from '@/components/StateTag.vue'
import BorrowDialog from '@/components/BorrowDialog.vue'
import { getOverview } from '@/api/stats'
import { returnBook } from '@/api/borrow'
import { useUserStore } from '@/stores/user'

const user = useUserStore()
const loading = ref(true)
const data = ref(null)
const borrowOpen = ref(false)
const acting = ref(0)

const pct = computed(() => {
  if (!data.value?.copies) return 0
  return Math.round((data.value.available / data.value.copies) * 100)
})

// 读者在首页也能自助借书，借阅人固定为本人
const selfReader = computed(() =>
  user.isAdmin || !user.userInfo.readerId
    ? null
    : {
        id: user.userInfo.readerId,
        realName: user.userInfo.realName,
        maxBorrow: user.userInfo.maxBorrow
      }
)

const categoryTotal = computed(() =>
  (data.value?.categoryStats || []).reduce((s, c) => s + c.total, 0) || 1
)

async function load() {
  loading.value = true
  try {
    data.value = await getOverview()
  } finally {
    loading.value = false
  }
}

async function giveBack(row) {
  acting.value = row.id
  try {
    await returnBook(row.id)
    ElMessage.success(`《${row.bookTitle}》已归还`)
    await load()
  } catch {
    /* 提示由拦截器给出 */
  } finally {
    acting.value = 0
  }
}

onMounted(load)
</script>

<template>
  <div>
    <PageHead zh="概览" en="Overview" desc="馆藏、借出与到期情况。数字全部来自当前借阅记录。">
      <button class="ef-btn go" type="button" @click="borrowOpen = true">
        {{ selfReader ? '自助借书' : '办理借书' }}
      </button>
      <button class="ef-btn" type="button" :disabled="loading" @click="load">刷新</button>
    </PageHead>

    <div v-if="loading && !data" class="loading-block">
      <span class="ef-skeleton line" style="width: 40%" />
      <span class="ef-skeleton line" style="width: 72%" />
      <span class="ef-skeleton line" style="width: 58%" />
    </div>

    <template v-else-if="data">
      <div class="stat-row rise">
        <div class="stat">
          <em>Copies</em>
          <b>{{ data.copies }}</b>
          <span>馆藏册数 · {{ data.kinds }} 种图书</span>
        </div>
        <div class="stat">
          <em>Available</em>
          <b>{{ data.available }}</b>
          <span>可借册数 · 占 {{ pct }}%</span>
        </div>
        <div class="stat">
          <em>On Loan</em>
          <b>{{ data.borrowing }}</b>
          <span>在借记录 · {{ data.dueSoon }} 条 3 天内到期</span>
        </div>
        <div class="stat" :class="{ 'is-alert': data.overdue > 0 }">
          <em>Overdue</em>
          <b>{{ data.overdue }}</b>
          <span>逾期未还 · 需要催还</span>
        </div>
      </div>

      <div class="dash-grid">
        <div class="dash-col">
          <section class="ef-panel ef-in-power" style="--i: 0">
            <h2>
              <span class="ef-pair">
                <span class="ef-eyebrow">Trend</span>
                <span>借阅趋势</span>
              </span>
              <RouterLink to="/borrow/records">全部记录</RouterLink>
            </h2>
            <TrendBars :data="data.trend" :max="data.trendMax" />
            <div class="ef-progress" role="progressbar" aria-label="可借比例" :aria-valuenow="pct" :style="{ '--p': pct / 100 }">
              <span class="ef-eyebrow">Available / 可借比例</span>
              <span class="ef-field">{{ String(pct).padStart(3, '0') }}%</span>
              <i></i>
            </div>
          </section>

          <section class="ef-panel ef-in-power" style="--i: 1">
            <h2>
              <span class="ef-pair">
                <span class="ef-eyebrow">Collection</span>
                <span>分类馆藏</span>
              </span>
              <RouterLink v-if="user.isAdmin" to="/book/category">分类维护</RouterLink>
            </h2>
            <ul class="ef-ledger">
              <li v-for="c in data.categoryStats" :key="c.id">
                <span>{{ c.name }} <span class="ef-field">{{ c.code }}</span></span>
                <span class="ef-field">
                  {{ c.kinds }} 种 │ {{ c.total }} 册 │ 可借 {{ c.available }}
                </span>
              </li>
            </ul>
            <p class="ef-field total-line">合计 {{ categoryTotal }} 册</p>
          </section>
        </div>

        <div class="dash-col">
          <section class="ef-panel ef-in-power" style="--i: 1">
            <h2>
              <span class="ef-pair">
                <span class="ef-eyebrow">Due</span>
                <span>到期与逾期</span>
              </span>
              <RouterLink to="/borrow/manage">借阅办理</RouterLink>
            </h2>
            <ul v-if="data.dueList.length" class="ef-rows">
              <li v-for="row in data.dueList" :key="row.id">
                <div>
                  <div>
                    {{ row.bookTitle }}
                    <StateTag :status="row.status" />
                  </div>
                  <div class="meta">
                    <span>{{ row.readerName }}</span>
                    <span>应还 {{ row.dueDate }}</span>
                    <span v-if="row.left >= 0">剩 {{ row.left }} 天</span>
                    <span v-else>逾期 {{ -row.left }} 天</span>
                  </div>
                </div>
                <div class="acts">
                  <button
                    class="ef-btn small"
                    type="button"
                    :disabled="acting === row.id"
                    @click="giveBack(row)"
                  >
                    {{ acting === row.id ? '归还中' : '归还' }}
                  </button>
                </div>
              </li>
            </ul>
            <p v-else class="ef-field">当前没有在借记录。</p>
          </section>

          <section class="ef-panel ef-in-power" style="--i: 2">
            <h2>
              <span class="ef-pair">
                <span class="ef-eyebrow">Rank</span>
                <span>借阅排行</span>
              </span>
              <span class="ef-field">按累计借出次数</span>
            </h2>
            <ol class="ef-records rank-list">
              <li v-for="(b, i) in data.topBooks" :key="b.id">
                <div class="ef-record">
                  <span class="ef-tag">No.{{ String(i + 1).padStart(3, '0') }}</span>
                  <span class="name">{{ b.title }}</span>
                  <span class="ef-field">{{ b.times }} 次</span>
                </div>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </template>

    <BorrowDialog v-model="borrowOpen" :self-reader="selfReader" @saved="load" />
  </div>
</template>

<style scoped>
.loading-block {
  display: grid;
  gap: 0.4rem;
  padding: 2rem 0;
}

.total-line {
  margin: 0.7rem 0 0;
  text-align: right;
}

.rank-list .ef-record {
  grid-template-columns: auto minmax(0, 1fr) auto;
}

.rank-list .name {
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-progress {
  margin-top: 0.2rem;
}
</style>
