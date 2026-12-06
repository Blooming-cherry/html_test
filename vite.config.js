import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 站点部署在域名根路径；kmt.html 作为独立静态页一起产出。
export default defineConfig({
  plugins: [vue()],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        kmt: 'kmt.html'
      }
    }
  }
})
