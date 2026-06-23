import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
            '@components': fileURLToPath(new URL('./src/components', import.meta.url)),
            '@pages': fileURLToPath(new URL('./src/pages', import.meta.url)),
            '@services': fileURLToPath(new URL('./src/services', import.meta.url)),
            '@models': fileURLToPath(new URL('./src/types/index.ts', import.meta.url)),
        },
    },
    server: {
        port: 3000,
        strictPort: true,
        host: '0.0.0.0',
        proxy: {
            '/content-api': {
                target: 'https://remyeats.com',
                changeOrigin: true,
                rewrite: (requestPath) => requestPath.replace(/^\/content-api/, '/api'),
            },
        },
    },
    build: { outDir: 'dist' },
})


