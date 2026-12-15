import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { allNavItems } from '@/config/navigation'
import { DashboardPage } from '@/pages/dashboard-page'
import { ErrorPage } from '@/pages/error-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { PlaceholderPage } from '@/pages/placeholder-page'

// Menu entries without a real page yet render the placeholder
const placeholderRoutes = allNavItems
  .filter((item) => item.path !== '/')
  .map((item) => ({ path: item.path.slice(1), element: <PlaceholderPage /> }))

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      ...placeholderRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
