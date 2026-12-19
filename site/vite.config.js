import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(async ({ command, isPreview }) => ({
  plugins: [vue(), command === 'serve' || isPreview ? (await import('./servidor/local.js')).apiLocal() : null],
  build: { sourcemap: false },
}))
