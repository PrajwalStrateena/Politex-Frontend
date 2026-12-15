import { z } from 'zod'

// Validates env vars at startup so misconfiguration fails loudly
const envSchema = z.object({
  VITE_APP_NAME: z.string().default('POLITEX'),
  VITE_API_BASE_URL: z.string().default('/api'),
})

export const env = envSchema.parse(import.meta.env)
