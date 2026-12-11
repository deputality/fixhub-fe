import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      // WebSocket-чат (SignalR): ws: true пропускает «апгрейд» соединения через прокси
      '/hubs': { target: 'http://127.0.0.1:8080', ws: true },
      '/uploads': 'http://127.0.0.1:8080',
      // страницы для превью ссылок в мессенджерах (Open Graph) отдаёт бэкенд
      '/share': 'http://127.0.0.1:8080',
    },
  },
})