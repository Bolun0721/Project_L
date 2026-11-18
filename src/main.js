import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

/**
 * 样式顺序（很重要）：
 *   1. Element Plus 基础样式：组件 JS 是按需的，但样式统一引入一次，
 *      保证它排在本项目覆盖之前——顺序乱掉的话，分页器、输入框这类
 *      "同权重"规则会被 Element 默认样式盖回去。
 *   2. 本项目：字体 → 设计套件 → Element 主题映射 → 版式。
 */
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
app.mount('#app')
