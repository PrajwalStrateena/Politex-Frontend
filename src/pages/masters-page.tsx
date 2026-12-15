import { Navigate, useParams } from 'react-router'
import { GeographyView, getMaster, MasterListNav, masters, MasterTable } from '@/features/masters'
import { NotFoundPage } from '@/pages/not-found-page'

/** /masters and /masters/:key — list of masters on the left, the selected master on the right */
export function MastersPage() {
  const { key } = useParams()
  if (!key) return <Navigate to={`/masters/${masters[0]!.key}`} replace />

  const config = getMaster(key)
  if (!config) return <NotFoundPage />

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <MasterListNav activeKey={key} />
      <div className="min-w-0">
        {config.screen === 'geography' ? (
          <GeographyView key={key} config={config} />
        ) : (
          <MasterTable key={key} config={config} />
        )}
      </div>
    </div>
  )
}
