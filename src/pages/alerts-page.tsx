import { BellRing, ChevronLeft, ChevronRight } from 'lucide-react'
import { useId } from 'react'
import { useSearchParams } from 'react-router'
import { useAlertRules, useAlerts, type AlertStatus } from '@/api/alertsApi'
import { Button } from '@/components/ui/button'
import { AlertItem } from '@/features/dashboard'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { number } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const STATUSES: Exclude<AlertStatus, 'open'>[] = ['unseen', 'seen', 'resolved', 'all']
const PAGE_SIZE = 20

/** Every alert, with filters kept in the link: status, rule and date raised. */
export function AlertsPage() {
  const t = useT()
  const ids = { rule: useId(), from: useId(), to: useId() }
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const status = (STATUSES as string[]).includes(get('status'))
    ? (get('status') as AlertStatus)
    : 'unseen'
  const page = Number(get('page')) || 0
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  const rules = useAlertRules()
  const list = useAlerts({
    status,
    rule: get('rule') || undefined,
    ward: get('ward') || undefined,
    from: get('from') || undefined,
    to: get('to') || undefined,
    page,
    pageSize: PAGE_SIZE,
  })
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <BellRing className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('alertsPage.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('alertsPage.subtitle')}</p>
        </div>
      </div>

      <div role="tablist" aria-label={t('alertsPage.title')} className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={status === s}
            onClick={() => set({ status: s === 'unseen' ? null : s })}
            className={cn(
              'h-9 rounded-lg border bg-card px-3 text-sm font-medium shadow-card hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
              status === s &&
                'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
            )}
          >
            {t(`alertsPage.status.${s}`)}
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-card sm:grid-cols-3">
        <label htmlFor={ids.rule} className="flex flex-col gap-1 text-xs font-medium">
          {t('alertsPage.rule')}
          <select
            id={ids.rule}
            value={get('rule')}
            onChange={(e) => set({ rule: e.target.value })}
            className={inputClass}
          >
            <option value="">{t('alertsPage.allRules')}</option>
            {rules.data?.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.from} className="flex flex-col gap-1 text-xs font-medium">
          {t('alertsPage.from')}
          <input
            id={ids.from}
            type="date"
            value={get('from')}
            onChange={(e) => set({ from: e.target.value })}
            className={inputClass}
          />
        </label>
        <label htmlFor={ids.to} className="flex flex-col gap-1 text-xs font-medium">
          {t('alertsPage.to')}
          <input
            id={ids.to}
            type="date"
            value={get('to')}
            min={get('from') || undefined}
            onChange={(e) => set({ to: e.target.value })}
            className={inputClass}
          />
        </label>
      </div>

      <section
        aria-busy={list.isPending || undefined}
        className="overflow-hidden rounded-xl border bg-card shadow-card"
      >
        <header className="flex items-center justify-between border-b px-4 py-2.5 text-sm">
          <span aria-live="polite" className="font-medium">
            {t('alertsPage.count', { count: number.format(total) })}
          </span>
        </header>
        {list.isPending ? (
          <p className="p-4 text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : list.isError ? (
          <div role="alert" className="flex items-center gap-3 p-4 text-sm">
            <span className="flex-1 text-critical">{list.error.message}</span>
            <Button variant="outline" size="sm" onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          </div>
        ) : list.data.items.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {t('alertsPage.empty')}
          </p>
        ) : (
          <ul className="divide-y">
            {list.data.items.map((a) => (
              <li key={a.id}>
                <AlertItem alert={a} showStatus />
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <footer className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-sm">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => set({ page: String(page - 1) })}
            >
              <ChevronLeft className="size-4" aria-hidden /> {t('alertsPage.previous')}
            </Button>
            <span className="text-xs text-muted-foreground">
              {t('alertsPage.page', { page: page + 1, pages })}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= pages}
              onClick={() => set({ page: String(page + 1) })}
            >
              {t('alertsPage.next')} <ChevronRight className="size-4" aria-hidden />
            </Button>
          </footer>
        )}
      </section>
    </div>
  )
}
