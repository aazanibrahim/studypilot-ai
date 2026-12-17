import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    watch: {
      // Large media and generated files can be locked by other apps; never crash the watcher for them.
      ignored: ['**/demo-video/**', '**/dist/**', '**/uploads/**', '**/*.mp4'],
    },
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
})
