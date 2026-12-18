import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `vite build --mode pages` builds for GitHub Pages, served at /studypilot-ai/.
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/studypilot-ai/' : '/',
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
}))
