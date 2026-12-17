import { LayoutDashboard } from 'lucide-react'
import { useMe } from '@/api/authApi'
import { SittingMlaLine } from '@/features/dashboard'
import { useT } from '@/lib/i18n'

/**
 * What needs action now. Thin page: it lays out the blocks; each block loads its own data
 * and shows its own loading, empty and error state.
 */
export function DashboardPage() {
  const t = useT()
  const me = useMe()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <LayoutDashboard className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('dashboard.subtitle', { area: me.data?.geoScopeName ?? 'Sangamner' })}
          </p>
        </div>
      </div>

      <SittingMlaLine />
    </div>
  )
}
