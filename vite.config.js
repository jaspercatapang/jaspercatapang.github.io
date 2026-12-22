import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  base: '/',
  build: isSsrBuild
    ? { outDir: '.ssr', copyPublicDir: false }
    : { outDir: 'docs' },
}))
