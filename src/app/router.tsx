import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { PageLoader } from '@/components/ui/page-loader'
import { allNavItems } from '@/config/navigation'
import { DashboardPage } from '@/pages/dashboard-page'
import { ErrorPage } from '@/pages/error-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { PlaceholderPage } from '@/pages/placeholder-page'

// Menu entries without a real page yet render the placeholder
const placeholderRoutes = allNavItems
  .filter((item) => item.path !== '/')
  .map((item) => ({ path: item.path.slice(1), element: <PlaceholderPage /> }))

// Dev-only pages. The lazy import sits inside the DEV check so production builds drop the chunk.
const StyleguideGridPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/styleguide-grid-page').then((m) => ({ default: m.StyleguideGridPage })),
    )
  : null

const devRoutes = StyleguideGridPage
  ? [
      {
        path: 'styleguide/grid',
        element: (
          <Suspense fallback={<PageLoader />}>
            <StyleguideGridPage />
          </Suspense>
        ),
      },
    ]
  : []

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      ...placeholderRoutes,
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
