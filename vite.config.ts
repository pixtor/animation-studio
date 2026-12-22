import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: { '/api': { target: 'http://127.0.0.1:4891', changeOrigin: false } },
    fs: {
      // Setting deny replaces the defaults. Keep Vite's secret patterns alongside private studio files.
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        '**/.studio-data/**',
        '**/server/**',
      ],
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 1024,
  },
})
