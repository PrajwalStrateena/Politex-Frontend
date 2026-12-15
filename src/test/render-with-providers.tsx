import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { MuiProvider } from '@/app/mui-provider'
import { i18n } from '@/i18n'

interface Options {
  /** Initial URL, e.g. '/masters/village?villages.q=pune' */
  route?: string
  /** Route pattern the element is mounted at (for useParams) */
  path?: string
}

/**
 * Render with everything a grid / Masters screen needs: MUI theme, a fresh
 * TanStack Query client (no retries, so error states show immediately), a
 * memory router (inspect `router.state.location`) and English i18n.
 */
export function renderWithProviders(ui: ReactElement, { route = '/', path = '*' }: Options = {}) {
  void i18n.changeLanguage('en')
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  })
  const router = createMemoryRouter([{ path, element: ui }], { initialEntries: [route] })
  const user = userEvent.setup()

  const view = render(
    <QueryClientProvider client={queryClient}>
      <MuiProvider>
        <RouterProvider router={router} />
      </MuiProvider>
    </QueryClientProvider>,
  )
  return { ...view, user, router, queryClient }
}
