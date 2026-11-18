import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { login as loginApi } from '@/api/auth'

/**
 * 登录态。持久化到 localStorage（key: libris-user），刷新不跳登录页。
 */
export const useUserStore = defineStore(
  'user',
  () => {
    const token = ref('')
    const role = ref('')
    const userInfo = ref({})

    const isAdmin = computed(() => role.value === 'admin')
    const displayName = computed(() => userInfo.value.realName || userInfo.value.username || '未登录')
    const roleLabel = computed(() => (role.value === 'admin' ? '馆员' : '读者'))

    async function login(form) {
      const data = await loginApi(form)
      token.value = data.token
      role.value = data.userInfo.role
      userInfo.value = data.userInfo
      return data
    }

    function logout() {
      token.value = ''
      role.value = ''
      userInfo.value = {}
    }

    return { token, role, userInfo, isAdmin, displayName, roleLabel, login, logout }
  },
  { persist: true }
)
