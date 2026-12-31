import { defineConfig } from 'vite'
export default defineConfig({ base: './', build: { target: 'es2023', chunkSizeWarningLimit: 1500 }, server: { host: '127.0.0.1' } })
