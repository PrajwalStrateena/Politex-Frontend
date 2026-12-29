import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { authKeys, type Permission, type SessionUser } from '@/api/authApi'

export const ALL_PERMISSIONS: Permission[] = [
  'masters.manage',
  'users.manage',
  'grievances.view',
  'grievances.assign',
  'grievances.close',
  'cadre.manage',
  'reports.view',
  'pii.reveal',
  'events.view',
  'events.manage',
  'expenses.view',
  'expenses.manage',
  'documents.read',
  'campaign.view',
]

/** A signed-in user; defaults to the MLA with every permission and no area limit. */
export function makeUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    code: 'MLA1',
    name: 'Test MLA',
    email: 'mla@test.local',
    role: 'MLA',
    roleName: 'MLA',
    permissions: ALL_PERMISSIONS,
    geoScope: null,
    geoScopeName: null,
    department: null,
    mustChangePassword: false,
    ...overrides,
  }
}

interface Options {
  /** Starting URL, e.g. "/?from=2026-12-01" */
  route?: string
  user?: SessionUser
  /** Pre-fill the query cache: [queryKey, data] pairs, so no request is made */
  data?: [readonly unknown[], unknown][]
  /** Other routes the page links to, so navigation can be asserted */
  routes?: RouteObject[]
}

/** Renders a page with a query client (cache pre-filled, no retries) and an in-memory router. */
export function renderPage(
  ui: ReactElement,
  { route = '/', user = makeUser(), data = [], routes = [] }: Options = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  })
  client.setQueryData(authKeys.me, user)
  for (const [key, value] of data) client.setQueryData(key, value)
  const router = createMemoryRouter([{ path: '*', element: ui }, ...routes], {
    initialEntries: [route],
  })
  const utils = render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...utils, client, router }
}
