import { z } from 'zod'

const flag = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true')

// Validates env vars at startup so misconfiguration fails loudly
const envSchema = z.object({
  VITE_APP_NAME: z.string().default('POLITEX'),
  VITE_API_BASE_URL: z.string().default('/api'),
  // Off unless set to "true"
  VITE_SHOW_DEVTOOLS: flag,
  // AI Assistant page and menu item; off until a local or paid model is chosen for real data
  VITE_ENABLE_ASSISTANT: flag,
})

export const env = envSchema.parse(import.meta.env)
