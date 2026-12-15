import { Navigate, useParams } from 'react-router'
import { GeographyView, getMaster, masters, MasterTable } from '@/features/masters'
import { NotFoundPage } from '@/pages/not-found-page'

/** /masters/:key — the sidebar's Masters sub-menu picks which master is shown */
export function MastersPage() {
  const { key } = useParams()
  if (!key) return <Navigate to={`/masters/${masters[0]!.key}`} replace />

  const config = getMaster(key)
  if (!config) return <NotFoundPage />

  return config.screen === 'geography' ? (
    <GeographyView key={key} config={config} />
  ) : (
    <MasterTable key={key} config={config} />
  )
}
