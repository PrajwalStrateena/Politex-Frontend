import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import { alertComplaintsLink, useMarkAlertSeen, type Alert } from '@/api/alertsApi'
import { Button } from '@/components/ui/button'
import { StatusLabel } from '@/components/ui/status-label'
import { useNow } from '@/hooks/use-now'
import { number } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useAlertsPanel } from '../hooks/use-alerts'
import { useWardFilter, withWard } from '../hooks/use-ward-filter'
import { duration, SEVERITY } from '../lib'
import { Block, SkeletonRows } from './block'

/** The 3 newest unseen alerts. Marking one seen moves it off the panel (it stays on /alerts). */
export function AlertsPanel({ className }: { className?: string }) {
  const t = useT()
  const { ward } = useWardFilter()
  const query = useAlertsPanel()
  const total = query.data?.total ?? 0

  return (
    <Block
      id="alerts"
      title={t('alerts.title')}
      query={query}
      className={className}
      skeleton={<SkeletonRows rows={3} height="h-[5.5rem]" />}
      action={
        <span
          aria-live="polite"
          className={
            total
              ? 'rounded-full bg-warning/20 px-2 py-0.5 text-xs font-semibold'
              : 'text-xs text-muted-foreground'
          }
        >
          {t('alerts.unseenCount', { count: number.format(total) })}
        </span>
      }
      footer={
        <Link
          to={withWard('/alerts', ward)}
          className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
        >
          {t('alerts.viewAll')} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {query.data?.items.length ? (
        <ul className="divide-y">
          {query.data.items.map((a) => (
            <li key={a.id}>
              <AlertItem alert={a} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t('alerts.empty')}</p>
      )}
    </Block>
  )
}

/** One alert: severity in words, what happened, when, and what to do about it */
export function AlertItem({ alert, showStatus = false }: { alert: Alert; showStatus?: boolean }) {
  const t = useT()
  const now = useNow(60_000).getTime()
  const { can } = usePermissions()
  const markSeen = useMarkAlertSeen()
  const severity = SEVERITY[alert.severity] ?? SEVERITY.info
  const link = alertComplaintsLink(alert)
  // Past times only: a few seconds of clock difference would otherwise read "in 0 min"
  const units = { min: t('unit.min'), h: t('unit.h'), d: t('unit.d') }
  const ago = (iso: string) => {
    const ms = now - new Date(iso).getTime()
    return ms < 60_000 ? t('time.justNow') : t('time.ago', { time: duration(ms, units) })
  }

  const seen = async () => {
    try {
      await markSeen.mutateAsync(alert.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not mark it seen')
    }
  }

  return (
    <div className="flex min-h-[5.5rem] flex-col gap-1.5 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <StatusLabel
          {...severity}
          label={t(`severity.${alert.severity}`)}
          className="font-semibold"
        />
        <span className="text-muted-foreground">
          {t('alerts.raised', { time: ago(alert.raisedAt) })}
        </span>
        {showStatus && alert.status === 'seen' && alert.seenAt && (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Check className="size-3.5 text-good" aria-hidden />
            {t('alerts.seenBy', {
              name: alert.seenByName ?? alert.seenBy ?? '—',
              time: ago(alert.seenAt),
            })}
          </span>
        )}
        {showStatus && alert.status === 'resolved' && alert.resolvedAt && (
          <span className="text-muted-foreground">
            {t('alerts.resolved', { time: ago(alert.resolvedAt) })}
          </span>
        )}
      </div>
      <p className="text-sm font-medium">{alert.title}</p>
      {alert.detail && <p className="text-xs text-muted-foreground">{alert.detail}</p>}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {link && (
          <Link
            to={link}
            className="inline-flex items-center gap-1 text-xs font-medium underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            {alert.ticketNo
              ? t('alerts.seeComplaint', { ticket: alert.ticketNo })
              : t('alerts.seeComplaints')}
            <ArrowRight className="size-3" aria-hidden />
          </Link>
        )}
        {alert.status === 'unseen' && can('grievances.assign') && (
          <Button
            variant="outline"
            size="sm"
            className="ml-auto h-7 px-2.5 text-xs"
            disabled={markSeen.isPending}
            onClick={() => void seen()}
          >
            <Check className="size-3.5" aria-hidden /> {t('alerts.markSeen')}
          </Button>
        )}
      </div>
    </div>
  )
}
