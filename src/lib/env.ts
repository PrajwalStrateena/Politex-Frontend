import { z } from 'zod'

// Validates env vars at startup so misconfiguration fails loudly
const envSchema = z.object({
  VITE_APP_NAME: z.string().default('POLITEX'),
  VITE_API_BASE_URL: z.string().default('/api'),
  // Masters use the in-memory mock API unless this is 'false'
  VITE_USE_MOCK_API: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
})

export const env = envSchema.parse(import.meta.env)
