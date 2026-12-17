import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Tests reuse the app's Vite config (the @ alias, React plugin) and run in jsdom
export default defineConfig((env) =>
  mergeConfig(viteConfig(env), {
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
      // Rendering whole pages in jsdom can be slow on office PCs
      testTimeout: 15_000,
    },
  }),
)
