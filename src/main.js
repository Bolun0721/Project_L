import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

import 'element-plus/dist/index.css'
import './styles/fonts.css'
import './styles/endfield.css'
import './styles/element-theme.css'
import './styles/app.css'

import App from './App.vue'
import router from './router'
import { useUiStore } from './stores/ui'

const app = createApp(App)

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
app.use(pinia)

// 把已保存的主题 / 变体写回 <html>，避免刷新后闪一下浅色
useUiStore(pinia).apply()

app.use(router)
app.use(ElementPlus, { locale: zhCn })
app.mount('#app')
