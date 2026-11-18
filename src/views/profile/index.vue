<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHead from '@/components/PageHead.vue'
import StateTag from '@/components/StateTag.vue'
import { useUserStore } from '@/stores/user'
import { useUiStore, PRESET_LABELS } from '@/stores/ui'
import { getBorrows } from '@/api/borrow'
import { resetDemoData } from '@/api/stats'

const user = useUserStore()
const ui = useUiStore()

const mine = ref([])
const mineSummary = ref({ borrowing: 0, overdue: 0, returned: 0, all: 0 })
const loading = ref(false)
const resetting = ref(false)

const presets = Object.entries(PRESET_LABELS).map(([key, label]) => ({ key, label }))

const facts = computed(() => [
  { k: '姓名', v: user.userInfo.realName || '—' },
  { k: '账号', v: user.userInfo.username || '—' },
  { k: '角色', v: user.roleLabel },
  { k: '可借额度', v: `${user.userInfo.maxBorrow ?? '—'} 册` }
])

async function loadMine() {
  if (!user.userInfo.readerId) return
  loading.value = true
  try {
    const data = await getBorrows({ readerId: user.userInfo.readerId, pageSize: 5 })
    mine.value = data.list
    mineSummary.value = data.summary
  } finally {
    loading.value = false
  }
}

async function reset() {
  try {
    await ElMessageBox.confirm(
      '演示数据会恢复到初始状态：新增的图书、读者与借阅记录都会消失，登录账号不受影响。',
      '重置演示数据？',
      { confirmButtonText: '重置', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  resetting.value = true
  try {
    const data = await resetDemoData()
    ElMessage.success(`已恢复：${data.books} 种图书、${data.borrows} 条借阅`)
    await loadMine()
  } finally {
    resetting.value = false
  }
}

onMounted(loadMine)
</script>

<template>
  <div>
    <PageHead zh="个人中心" en="Account" desc="账号信息、我的借阅，以及演示数据与外观设置。">
      <button class="ef-btn" type="button" :disabled="loading" @click="loadMine">刷新</button>
    </PageHead>

    <div class="profile-grid">
      <div class="dash-col">
        <section class="ef-panel">
          <h2>
            <span class="ef-pair">
              <span class="ef-eyebrow">Identity</span>
              <span>账号信息</span>
            </span>
            <span class="ef-field">{{ user.userInfo.readerId ? `读者 No.${user.userInfo.readerId}` : '未绑定读者' }}</span>
          </h2>
          <ul class="ef-ledger">
            <li v-for="f in facts" :key="f.k">
              <span>{{ f.k }}</span>
              <span class="ef-field">{{ f.v }}</span>
            </li>
          </ul>
        </section>

        <section class="ef-panel">
          <h2>
            <span class="ef-pair">
              <span class="ef-eyebrow">My Loans</span>
              <span>我的借阅</span>
            </span>
            <span class="ef-field">
              在借 {{ mineSummary.borrowing }} │ 逾期 {{ mineSummary.overdue }} │ 累计 {{ mineSummary.all }}
            </span>
          </h2>
          <ul v-if="mine.length" class="ef-rows">
            <li v-for="row in mine" :key="row.id">
              <div>
                <div>
                  {{ row.bookTitle }}
                  <StateTag :status="row.status" />
                </div>
                <div class="meta">
                  <span>借出 {{ row.borrowDate }}</span>
                  <span>应还 {{ row.dueDate }}</span>
                  <span v-if="row.returnDate">归还 {{ row.returnDate }}</span>
                </div>
              </div>
              <div class="acts">
                <RouterLink class="ef-btn small" to="/borrow/manage">去办理</RouterLink>
              </div>
            </li>
          </ul>
          <p v-else class="ef-field">这个账号还没有借阅记录。</p>
        </section>
      </div>

      <div class="dash-col">
        <section class="ef-panel">
          <h2>
            <span class="ef-pair">
              <span class="ef-eyebrow">Appearance</span>
              <span>外观</span>
            </span>
          </h2>
          <div class="setting-row">
            <div>
              <b>深浅主题</b>
              <small>深色是完整的一套配色，不是把浅色反过来。</small>
            </div>
            <el-switch
              :model-value="ui.isDark"
              aria-label="深色主题"
              @change="(v) => ui.setTheme(v ? 'dark' : 'light')"
            />
          </div>
          <div class="setting-row">
            <div>
              <b>配色方案</b>
              <small>同一套布局，换强调色、纸色、切角与底纹；当前：{{ PRESET_LABELS[ui.preset] }}</small>
            </div>
          </div>
          <div class="swatch-row">
            <button
              v-for="p in presets"
              :key="p.key"
              class="ef-chip"
              type="button"
              :aria-pressed="ui.preset === p.key"
              @click="ui.setPreset(p.key)"
            >
              {{ p.label }}
            </button>
          </div>
        </section>

        <section class="ef-panel">
          <h2>
            <span class="ef-pair">
              <span class="ef-eyebrow">Data</span>
              <span>演示数据</span>
            </span>
          </h2>
          <div class="setting-row">
            <div>
              <b>重置为初始数据</b>
              <small>
                数据存放在本机浏览器（localStorage）。重置后恢复 28 种图书、8 位读者与 21 条借阅记录。
              </small>
            </div>
            <button class="ef-btn small danger" type="button" :disabled="resetting" @click="reset">
              {{ resetting ? '重置中' : '重置数据' }}
            </button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
