<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { health } from '@/api/auth'
import { getPublicStats } from '@/api/stats'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const user = useUserStore()

const formRef = ref(null)
const busy = ref(false)
const facts = ref({ kinds: '—', copies: '—', available: '—', readerTotal: '—', borrowing: '—' })

const form = reactive({ username: '', password: '' })

const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

onMounted(async () => {
  // 部署自检：能拿到数据说明静态托管与内置数据层都正常
  health().catch(() => {})
  try {
    facts.value = await getPublicStats()
  } catch {
    /* 首屏数字拿不到不影响登录 */
  }
})

function fill(username, password) {
  form.username = username
  form.password = password
}

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  busy.value = true
  try {
    await user.login({ ...form })
    ElMessage.success(`已登录：${user.displayName}`)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    router.replace(redirect)
  } catch {
    /* 账号密码错误由拦截器提示 */
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="ef-tri" aria-hidden="true"><i></i><i></i><i></i></div>

    <section class="login-intro">
      <p class="ef-eyebrow slash">Library System / 2026</p>
      <h1 class="ef-wordmark">
        <span class="solid">书库</span>
        <span class="hollow" aria-hidden="true">Libris</span>
      </h1>
      <p class="ef-lede">
        一个馆藏、借还、读者与统计合在一处的管理台。图书入库、借出登记、到期提醒都在这一个界面里完成，
        借还规则由数据层把关，页面上只给结果。
      </p>
      <p><span class="ef-marker">登录后即可办理借还，数据保存在本机浏览器里。</span></p>

      <div class="login-facts">
        <div>
          <b>{{ facts.kinds }}</b>
          <span>Book Titles</span>
        </div>
        <div>
          <b>{{ facts.copies }}</b>
          <span>Copies</span>
        </div>
        <div>
          <b>{{ facts.available }}</b>
          <span>Available</span>
        </div>
        <div>
          <b>{{ facts.readerTotal }}</b>
          <span>Readers</span>
        </div>
      </div>
    </section>

    <section class="login-side">
      <div class="login-card ef-panel cut-br">
        <p class="ef-eyebrow slash">Sign In / 登录</p>
        <h2>进入管理台</h2>
        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
          <el-form-item label="账号" prop="username">
            <el-input v-model="form.username" autocomplete="username" placeholder="admin 或 reader" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              autocomplete="current-password"
              placeholder="演示账号密码见下方"
              @keyup.enter="submit"
            />
          </el-form-item>

          <div class="demo-accounts">
            <button class="ef-btn small go" type="button" :disabled="busy" @click="fill('admin', 'admin123')">
              填入馆员账号
            </button>
            <button class="ef-btn small" type="button" :disabled="busy" @click="fill('reader', 'reader123')">
              填入读者账号
            </button>
          </div>

          <p class="hint">
            馆员 <code>admin</code> / <code>admin123</code>：全部功能；<br />
            读者 <code>reader</code> / <code>reader123</code>：借还、记录与个人中心。数据只存在本机，
            个人中心可一键还原演示数据。
          </p>

          <button class="ef-btn go login-submit" type="submit" :aria-busy="busy" :disabled="busy">
            {{ busy ? '登录中' : '登录' }}
          </button>
        </el-form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.login-submit {
  width: 100%;
  margin-top: 1.1rem;
  justify-content: center;
}
.login-card.el-form {
  padding-top: 1.4rem;
}
</style>
