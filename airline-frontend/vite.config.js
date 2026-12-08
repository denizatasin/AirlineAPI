import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Tarayıcıdan /api ile başlayan her istek, arka plandaki .NET API'ye yönlendirilir.
      '/api': {
        target: 'http://localhost:5268', // <-- BURAYI KENDİ API PORTUNLA DEĞİŞTİR
        changeOrigin: true,
        secure: false, // geliştirme sertifikası "güvenilmez" göründüğü için gerekli
      },
    },
  },
})