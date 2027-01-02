import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // 오류가 난 곳을 원래 코드로 본다. 레포가 공개라 함께 올려도 새로 드러나는 것이 없다. 레포를 비공개로 바꾸면 끈다
  build: { sourcemap: true },
  // 실서버로 개발할 때. 운영처럼 화면과 API를 같은 주소로 연다
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: { environment: 'jsdom', restoreMocks: true },
})
