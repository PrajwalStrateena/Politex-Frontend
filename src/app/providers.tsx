import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import { GlobalLoadingBar } from '@/components/ui/loader'
import { env } from '@/lib/env'
import { queryClient } from '@/lib/query-client'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <GlobalLoadingBar />
      {children}
      <Toaster richColors position="top-right" />
      {/* Never in a production build: needs the dev server and an explicit opt-in */}
      {import.meta.env.DEV && env.VITE_SHOW_DEVTOOLS && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  )
}
