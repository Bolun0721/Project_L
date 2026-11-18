import axios from 'axios'
import { ElMessage } from 'element-plus'
import { createMockAdapter } from './mockAdapter'
import { useUserStore } from '@/stores/user'
import router from '@/router'

/**
 * 统一请求实例。
 * 数据来自内置 adapter（见 mockAdapter.js）：开发、预览、构建产物完全一致。
 * 对接真实后端时：删掉 adapter 这一行，把 .env 里的 VITE_API_BASE 指向服务端。
 */
const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 8000,
  adapter: createMockAdapter()
})

request.interceptors.request.use((cfg) => {
  // 在回调内取 store，避免 request → store → api → request 的循环依赖
  const user = useUserStore()
  if (user.token) cfg.headers.Authorization = `Bearer ${user.token}`
  return cfg
})

request.interceptors.response.use(
  (res) => {
    const body = res.data
    if (!body || body.code !== 200) {
      const code = body?.code
      const message = body?.message || '请求失败'
      if (code === 401) {
        // 会话失效：清登录态并由路由守卫接管（不在拦截器里直接 push，避免重复跳转）
        useUserStore().logout()
        if (router.currentRoute.value.path !== '/login') router.push('/login')
      } else if (code === 403) {
        ElMessage.warning(message)
      } else {
        ElMessage.error(message)
      }
      return Promise.reject(Object.assign(new Error(message), { code }))
    }
    return body.data
  },
  (err) => {
    ElMessage.error(`网络异常：${err.message}`)
    return Promise.reject(err)
  }
)

export default request
