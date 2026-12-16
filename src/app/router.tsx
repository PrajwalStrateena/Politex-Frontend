import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { DashboardPage } from '@/pages/dashboard-page'
import { ErrorPage } from '@/pages/error-page'
import { NotFoundPage } from '@/pages/not-found-page'

// Masters is loaded on demand so the dashboard bundle stays small
// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const MastersPage = lazy(() =>
  import('@/pages/masters-page').then((m) => ({ default: m.MastersPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const ChatPage = lazy(() => import('@/pages/chat-page').then((m) => ({ default: m.ChatPage })))

const loading = <p className="py-12 text-center text-sm text-muted-foreground">Loading…</p>

const chatPage = (
  <Suspense fallback={loading}>
    <ChatPage />
  </Suspense>
)

const mastersPage = (
  <Suspense fallback={loading}>
    <MastersPage />
  </Suspense>
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'assistant', element: chatPage },
      { path: 'masters', element: mastersPage },
      { path: 'masters/:key', element: mastersPage },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
