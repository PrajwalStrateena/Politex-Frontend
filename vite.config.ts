import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 3000,
      open: true,
      // Requests to /api are forwarded to the backend during development
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
          changeOrigin: true,
          // Multi-office backend in development: which office to open (needs ALLOW_TENANT_HEADER=true there)
          headers: env.VITE_TENANT ? { 'X-Politex-Tenant': env.VITE_TENANT } : undefined,
        },
      },
    },
    preview: {
      port: 4173,
    },
  }
})
