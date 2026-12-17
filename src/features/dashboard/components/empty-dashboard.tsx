import { FileSpreadsheet, MessageSquarePlus } from 'lucide-react'
import { Link } from 'react-router'
import { usePermissions } from '@/api/authApi'
import { useT } from '@/lib/i18n'

/** Shown instead of the lists while no complaint has been registered yet. */
export function EmptyDashboard() {
  const t = useT()
  const { can } = usePermissions()
  const canAdd = can('grievances.assign')
  return (
    <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-accent/15 text-accent-foreground">
        <MessageSquarePlus className="size-5" aria-hidden />
      </span>
      <h2 className="text-base font-semibold">{t('dashboard.emptyTitle')}</h2>
      <p className="max-w-lg text-sm text-muted-foreground">
        {canAdd ? t('dashboard.emptyText') : t('dashboard.emptyNoRights')}
      </p>
      {canAdd && (
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <Link
            to="/grievances?new=1"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            <MessageSquarePlus className="size-4 text-accent" aria-hidden />{' '}
            {t('dashboard.emptyAdd')}
          </Link>
          <Link
            to="/grievances/import"
            className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            <FileSpreadsheet className="size-4 text-accent" aria-hidden />{' '}
            {t('dashboard.emptyImport')}
          </Link>
        </div>
      )}
    </section>
  )
}
