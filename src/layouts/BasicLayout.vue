<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useUiStore } from '@/stores/ui'
import { getOverview } from '@/api/stats'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const ui = useUiStore()

const overdue = ref(0)
const todayText = computed(() => new Date().toLocaleDateString('sv-SE').replaceAll('-', '.'))

const nav = computed(() =>
  [
    { to: '/dashboard', zh: '概览', en: 'Overview' },
    { to: '/book/list', zh: '图书', en: 'Books' },
    { to: '/book/category', zh: '分类', en: 'Categories', admin: true },
    { to: '/borrow/manage', zh: '借阅', en: 'Lending' },
    { to: '/borrow/records', zh: '记录', en: 'Records' },
    { to: '/reader', zh: '读者', en: 'Readers', admin: true },
    { to: '/profile', zh: '我的', en: 'Account' }
  ].filter((item) => !item.admin || user.isAdmin)
)

const isActive = (item) => route.path === item.to

async function refreshBadge() {
  if (!user.token) return
  try {
    const data = await getOverview()
    overdue.value = data.overdue
  } catch {
    /* 看板数据拿不到不影响导航 */
  }
}

function signOut() {
  user.logout()
  router.push('/login')
}

onMounted(refreshBadge)
watch(() => route.path, refreshBadge)
// 借还之后回看板 / 换页时，标记会跟着刷新
watch(() => route.query, refreshBadge)
</script>

<template>
  <div class="app-shell">
    <div class="ef-tri" aria-hidden="true"><i></i><i></i><i></i></div>

    <header class="ef-cmdbar">
      <RouterLink class="brand" to="/dashboard" aria-label="书库管理首页">
        <span class="seal" aria-hidden="true">书</span>
        LIBRIS
      </RouterLink>

      <nav aria-label="主导航">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          :aria-current="isActive(item) ? 'page' : undefined"
        >
          {{ item.zh }}
          <small>{{ item.en }}</small>
          <span v-if="item.to === '/borrow/manage' && overdue > 0" class="count">{{ overdue }}</span>
        </RouterLink>
      </nav>

      <div class="util">
        <span class="cmdbar-user">
          <span class="who">
            <b>{{ user.displayName }}</b>
            <small>{{ user.roleLabel }} · {{ todayText }}</small>
          </span>
          <button class="ef-btn small" type="button" @click="ui.toggleTheme()">
            {{ ui.isDark ? '浅色' : '深色' }}
          </button>
          <button class="ef-btn small" type="button" @click="signOut">退出</button>
        </span>
      </div>
    </header>

    <main class="app-main">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.page-enter-active {
  animation: ef-page-in 0.28s var(--ef-mech) both;
}
.page-leave-active {
  transition: opacity 0.12s linear;
}
.page-leave-to {
  opacity: 0;
}
@keyframes ef-page-in {
  from {
    opacity: 0;
    clip-path: inset(0 0 8% 0);
  }
  to {
    opacity: 1;
    clip-path: inset(0);
  }
}
</style>
