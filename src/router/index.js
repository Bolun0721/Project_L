import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/index.vue'),
    meta: { public: true, title: '登录' }
  },
  {
    path: '/',
    component: () => import('@/layouts/BasicLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '看板', en: 'Overview' }
      },
      {
        path: 'book/list',
        name: 'book-list',
        component: () => import('@/views/book/List.vue'),
        meta: { title: '图书', en: 'Books' }
      },
      {
        path: 'book/category',
        name: 'book-category',
        component: () => import('@/views/book/Category.vue'),
        meta: { title: '分类', en: 'Categories', adminOnly: true }
      },
      {
        path: 'borrow/manage',
        name: 'borrow-manage',
        component: () => import('@/views/borrow/Manage.vue'),
        meta: { title: '借阅办理', en: 'Lending' }
      },
      {
        path: 'borrow/records',
        name: 'borrow-records',
        component: () => import('@/views/borrow/Records.vue'),
        meta: { title: '借阅记录', en: 'Records' }
      },
      {
        path: 'reader',
        name: 'reader',
        component: () => import('@/views/reader/index.vue'),
        meta: { title: '读者', en: 'Readers', adminOnly: true }
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('@/views/profile/index.vue'),
        meta: { title: '个人中心', en: 'Account' }
      }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach((to) => {
  const user = useUserStore()

  if (to.meta.public) {
    // 已登录还去登录页，直接回看板
    return user.token && to.path === '/login' ? { path: '/dashboard' } : true
  }

  if (!user.token) {
    return { path: '/login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } }
  }

  if (to.meta.adminOnly && user.role !== 'admin') {
    ElMessage.warning('仅馆员可访问该页面')
    return { path: '/dashboard' }
  }

  return true
})

router.afterEach((to) => {
  const title = to.meta.title ? `${to.meta.title} · 书库管理` : '书库管理 · Libris'
  document.title = title
})

export default router
