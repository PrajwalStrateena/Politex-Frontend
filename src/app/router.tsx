import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { Loader } from '@/components/ui/loader'
import { RequireAuth } from '@/features/auth'
import { ReferenceGate } from '@/features/auth/components/reference-gate'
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

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const WardMapPage = lazy(() =>
  import('@/pages/ward-map-page').then((m) => ({ default: m.WardMapPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const WardPage = lazy(() => import('@/pages/ward-page').then((m) => ({ default: m.WardPage })))

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const AuditPage = lazy(() => import('@/pages/audit-page').then((m) => ({ default: m.AuditPage })))

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const PrivacyPage = lazy(() =>
  import('@/pages/privacy-page').then((m) => ({ default: m.PrivacyPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const WorkDonePage = lazy(() =>
  import('@/pages/work-done-page').then((m) => ({ default: m.WorkDonePage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const DocumentsPage = lazy(() =>
  import('@/pages/documents-page').then((m) => ({ default: m.DocumentsPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const SuperDataPage = lazy(() =>
  import('@/pages/super-data-page').then((m) => ({ default: m.SuperDataPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const EventsPage = lazy(() =>
  import('@/pages/events-page').then((m) => ({ default: m.EventsPage })),
)
// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const ExpensesPage = lazy(() =>
  import('@/pages/expenses-page').then((m) => ({ default: m.ExpensesPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const VoterRollPage = lazy(() =>
  import('@/pages/voter-roll-page').then((m) => ({ default: m.VoterRollPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const VoterMapPage = lazy(() =>
  import('@/pages/voter-map-page').then((m) => ({ default: m.VoterMapPage })),
)

// oxlint-disable-next-line react/only-export-components -- route module, not hot-reloaded UI
const FamiliesPage = lazy(() =>
  import('@/pages/families-page').then((m) => ({ default: m.FamiliesPage })),
)

const loading = <Loader />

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

const wardMapPage = (
  <Suspense fallback={loading}>
    <WardMapPage />
  </Suspense>
)

const wardPage = (
  <Suspense fallback={loading}>
    <WardPage />
  </Suspense>
)

const auditPage = (
  <Suspense fallback={loading}>
    <AuditPage />
  </Suspense>
)

const privacyPage = (
  <Suspense fallback={loading}>
    <PrivacyPage />
  </Suspense>
)

const workDonePage = (
  <Suspense fallback={loading}>
    <WorkDonePage />
  </Suspense>
)

const superDataPage = (
  <Suspense fallback={loading}>
    <SuperDataPage />
  </Suspense>
)

const documentsPage = (
  <Suspense fallback={loading}>
    <DocumentsPage />
  </Suspense>
)

const eventsPage = (
  <Suspense fallback={loading}>
    <EventsPage />
  </Suspense>
)

const expensesPage = (
  <Suspense fallback={loading}>
    <ExpensesPage />
  </Suspense>
)

const voterRollPage = (
  <Suspense fallback={loading}>
    <VoterRollPage />
  </Suspense>
)

const voterMapPage = (
  <Suspense fallback={loading}>
    <VoterMapPage />
  </Suspense>
)

const familiesPage = (
  <Suspense fallback={loading}>
    <FamiliesPage />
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
        <ReferenceGate>
          <AppLayout />
        </ReferenceGate>
      </RequireAuth>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'grievances', element: grievancesPage },
      { path: 'grievances/import', element: importPage },
      { path: 'grievances/:ticket', element: complaintPage },
      { path: 'alerts', element: alertsPage },
      { path: 'map', element: wardMapPage },
      { path: 'wards/:wardCode', element: wardPage },
      { path: 'audit', element: auditPage },
      { path: 'privacy', element: privacyPage },
      { path: 'work-done', element: workDonePage },
      { path: 'events', element: eventsPage },
      { path: 'expenses', element: expensesPage },
      { path: 'super-data', element: superDataPage },
      { path: 'election-history', element: electionHistoryPage },
      { path: 'documents', element: documentsPage },
      { path: 'documents/:id', element: documentsPage },
      { path: 'voter-roll', element: voterRollPage },
      { path: 'voter-map', element: voterMapPage },
      { path: 'families', element: familiesPage },
      // Off until a local or paid model is chosen for real citizen data (VITE_ENABLE_ASSISTANT)
      ...(env.VITE_ENABLE_ASSISTANT ? [{ path: 'assistant', element: chatPage }] : []),
      { path: 'masters', element: mastersPage },
      { path: 'masters/:key', element: mastersPage },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
