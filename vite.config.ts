import { realpathSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 工作区目录可能是符号链接，统一使用真实路径避免构建时路径不一致
const root = realpathSync(process.cwd())

export default defineConfig({
  root,
  plugins: [vue()],
  server: {
    // allowedHosts:['60ddfd68.r3.cpolar.top'],
    host: '0.0.0.0',
    port: 9529,
    strictPort: true,
    proxy: {
      '/api': {
        // 后端与 Vite 运行在同一台机器，用回环地址更稳定，避免本机 IP 变化导致代理失败
        target: 'http://127.0.0.1:9528',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
})
