import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Proxy API calls to FastAPI during development
    proxy: {
      '/submit':     'http://localhost:8000',
      '/analytics':  'http://localhost:8000',
      '/rca':        'http://localhost:8000',
      '/complaints': 'http://localhost:8000',
    },
  },
})
