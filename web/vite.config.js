import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // fetch("/api/...") reaches FastAPI without CORS setup
    proxy: { '/api': 'http://localhost:8000' },
  },
})
