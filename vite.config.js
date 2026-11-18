import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  // 部署在域名根目录；若放到子路径，改这里并同步 router 的 base
  base: '/',
  plugins: [vue()],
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
})
