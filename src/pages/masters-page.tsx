import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { usePermissions } from '@/api/authApi'
import type { MasterRecord } from '@/api/mastersApi'
import { ResetPasswordDialog } from '@/features/auth'
import { GeographyView, getMaster, masters, MasterTable } from '@/features/masters'
import { NotFoundPage } from '@/pages/not-found-page'

/** /masters/:key — the sidebar's Masters sub-menu picks which master is shown */
export function MastersPage() {
  const { key } = useParams()
  const { can } = usePermissions()
  const [resetting, setResetting] = useState<MasterRecord | null>(null)
  if (!key) return <Navigate to={`/masters/${masters[0]!.key}`} replace />

  const found = getMaster(key)
  if (!found) return <NotFoundPage />

  // Users and roles need users.manage, everything else masters.manage; others see a read-only list.
  // The API enforces the same rule.
  const canEdit = can(key === 'user' || key === 'role' ? 'users.manage' : 'masters.manage')
  const config = canEdit ? found : { ...found, readOnly: true }

  return config.screen === 'geography' ? (
    <GeographyView key={key} config={config} />
  ) : (
    <>
      <MasterTable
        key={key}
        config={config}
        extraRowActions={
          key === 'user' && can('users.manage')
            ? (row) => [
                {
                  label: 'Set one-time password',
                  icon: KeyRound,
                  onClick: () => setResetting(row),
                },
              ]
            : undefined
        }
      />
      {resetting && <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />}
    </>
  )
}
