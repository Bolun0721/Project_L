import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

// importStyle: false：组件样式不随组件自动注入，改为在 main.js 里按固定顺序引入一次。
// 原因：自动注入的样式属于各路由 chunk，加载顺序晚于本项目样式，会把主题覆盖打乱
// （分页器、输入框这类"同权重"规则会被 Element 默认样式盖回去）。
const elementResolver = () => ElementPlusResolver({ importStyle: false })

// 构建完成后复制一份 index.html 作 404.html：
// GitHub Pages 对不存在的路径返回 404.html，SPA 的 history 路由才能刷新不 404。
const spaFallback = () => ({
  name: 'spa-404-fallback',
  apply: 'build',
  closeBundle() {
    const dir = path.resolve('dist')
    const index = path.join(dir, 'index.html')
    if (fs.existsSync(index)) fs.copyFileSync(index, path.join(dir, '404.html'))
  }
})

export default defineConfig(({ mode }) => {
  // 本地 npm run build 默认 base='/'；GitHub Pages 用 npm run build:pages（mode=pages）时自动取 /Project_L/
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE || (mode === 'pages' ? '/Project_L/' : '/'),
    plugins: [
      vue(),
      // Element Plus 按需导入：只有用到的组件/函数进入打包结果
      AutoImport({
        resolvers: [elementResolver()],
        dts: false
      }),
      Components({
        resolvers: [elementResolver()],
        dts: false,
        // v-loading 等指令也按需注册
        directives: true
      }),
      spaFallback()
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    },
    server: {
      port: 5173,
      host: '127.0.0.1',
      // vendor/ 是视觉参考原文、tools/ 与 screenshots/ 是开发脚本产物，都不参与构建；
      // *.tmpdir 是编辑器/工具写文件时的临时目录，监听它会触发 EBUSY。
      watch: {
        ignored: ['**/vendor/**', '**/tools/**', '**/screenshots/**', '**/.npm-cache/**', '**/*.tmpdir/**'],
        usePolling: true,
        interval: 400
      }
    },
    // 只把 index.html 当作入口，避免扫描 vendor 里的参考模板
    optimizeDeps: {
      entries: ['index.html']
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        input: { main: fileURLToPath(new URL('./index.html', import.meta.url)) }
      }
    }
  }
})
