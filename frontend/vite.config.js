import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const apiProxy = {
  target: 'http://127.0.0.1:8000',
  changeOrigin: true,
  rewrite: path => path.replace(/^\/api/, ''),
  configure: proxy => {
    proxy.on('error', (error, _request, response) => {
      if (!response || !('writeHead' in response) || response.headersSent || response.destroyed) return

      response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify({
        success: false,
        message: `PHP backend unavailable: ${error.message}`,
      }))
    })
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': apiProxy,
    },
  },
})
