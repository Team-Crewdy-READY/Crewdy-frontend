import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // 실서버로 개발할 때. 운영처럼 화면과 API를 같은 주소로 연다
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: { environment: 'jsdom', restoreMocks: true },
})
