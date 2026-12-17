import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { RequireAuth } from '@/features/auth'
import { LoginPage } from '@/pages/login-page'
import { env } from '@/lib/env'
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

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const GrievancesPage = lazy(() =>
  import('@/pages/grievances-page').then((m) => ({ default: m.GrievancesPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const ComplaintPage = lazy(() =>
  import('@/pages/complaint-page').then((m) => ({ default: m.ComplaintPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const ImportPage = lazy(() =>
  import('@/pages/import-page').then((m) => ({ default: m.ImportPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const ElectionHistoryPage = lazy(() =>
  import('@/pages/election-history-page').then((m) => ({ default: m.ElectionHistoryPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const AlertsPage = lazy(() =>
  import('@/pages/alerts-page').then((m) => ({ default: m.AlertsPage })),
)

const loading = <p className="py-12 text-center text-sm text-muted-foreground">Loading…</p>

const chatPage = (
  <Suspense fallback={loading}>
    <ChatPage />
  </Suspense>
)

const grievancesPage = (
  <Suspense fallback={loading}>
    <GrievancesPage />
  </Suspense>
)

const complaintPage = (
  <Suspense fallback={loading}>
    <ComplaintPage />
  </Suspense>
)

const importPage = (
  <Suspense fallback={loading}>
    <ImportPage />
  </Suspense>
)

const electionHistoryPage = (
  <Suspense fallback={loading}>
    <ElectionHistoryPage />
  </Suspense>
)

const alertsPage = (
  <Suspense fallback={loading}>
    <AlertsPage />
  </Suspense>
)

const mastersPage = (
  <Suspense fallback={loading}>
    <MastersPage />
  </Suspense>
)

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <ErrorPage /> },
  {
    path: '/',
    // Every page except /login needs a signed-in user
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'grievances', element: grievancesPage },
      { path: 'grievances/import', element: importPage },
      { path: 'grievances/:ticket', element: complaintPage },
      { path: 'alerts', element: alertsPage },
      { path: 'election-history', element: electionHistoryPage },
      // Off until a local or paid model is chosen for real citizen data (VITE_ENABLE_ASSISTANT)
      ...(env.VITE_ENABLE_ASSISTANT ? [{ path: 'assistant', element: chatPage }] : []),
      { path: 'masters', element: mastersPage },
      { path: 'masters/:key', element: mastersPage },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
