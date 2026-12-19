import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { PriorityChip } from '@/features/grievances'
import { useNow } from '@/hooks/use-now'
import { number } from '@/lib/format'
import { useLanguage, useT, type MessageKey } from '@/lib/i18n'
import { NEEDS_ACTION_ROWS, useNeedsAction } from '../hooks/use-needs-action'
import { useWardFilter, withWard } from '../hooks/use-ward-filter'
import { topRows } from '../lib'
import { Block, SkeletonRows } from './block'
import { DueChip } from './due-chip'

/** Open complaints to act on today. A row opens the complaint; no citizen details are shown. */
export function NeedsActionList({ className }: { className?: string }) {
  const t = useT()
  const { ward } = useWardFilter()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const now = useNow(60_000).getTime()
  const query = useNeedsAction()
  const rows = query.data ? topRows(query.data.items) : []
  const total = query.data?.total ?? 0
  const local = (en: string | null, mr: string | null) => (language === 'mr' && mr) || en || '—'

  return (
    <Block
      title={t('needs.title')}
      helper={t('needs.helper')}
      query={query}
      className={className}
      skeleton={<SkeletonRows rows={NEEDS_ACTION_ROWS} height="h-[3.25rem]" />}
      action={
        total > rows.length ? (
          <span className="text-xs text-muted-foreground">
            {t('needs.more', { shown: rows.length, total: number.format(total) })}
          </span>
        ) : undefined
      }
      footer={
        <Link
          to={withWard('/grievances?status=open&sort=dueAt', ward)}
          className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
        >
          {t('needs.viewAll')} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t('needs.empty')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-4 py-2 font-medium">
                  {t('needs.ticket')}
                </th>
                <th scope="col" className="px-2 py-2 font-medium">
                  {t('needs.place')}
                </th>
                <th scope="col" className="hidden px-2 py-2 font-medium md:table-cell">
                  {t('needs.category')}
                </th>
                <th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell">
                  {t('needs.priority')}
                </th>
                <th scope="col" className="px-2 py-2 font-medium">
                  {t('needs.due')}
                </th>
                <th scope="col" className="hidden px-4 py-2 font-medium sm:table-cell">
                  {t('needs.assigned')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.ticketNo}
                  onClick={() => navigate(`/grievances/${r.ticketNo}`)}
                  className="h-[3.25rem] cursor-pointer border-b last:border-0 hover:bg-muted/50"
                >
                  <td className="py-2 pr-2 pl-4 whitespace-nowrap sm:pr-4">
                    {/* The link is the keyboard way in; the whole row is clickable for the mouse */}
                    <Link
                      to={`/grievances/${r.ticketNo}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-xs font-semibold underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                    >
                      {r.ticketNo}
                    </Link>
                  </td>
                  <td className="max-w-[9rem] px-2 py-2 sm:max-w-[10rem]">
                    <span className="block truncate" title={local(r.placeName, r.placeNameMr)}>
                      {local(r.placeName, r.placeNameMr)}
                    </span>
                    <span
                      className="block truncate text-xs text-muted-foreground md:hidden"
                      title={local(r.categoryName, r.categoryNameMr)}
                    >
                      {local(r.categoryName, r.categoryNameMr)}
                    </span>
                    {/* Phones: priority sits under the place so the row fits without scrolling */}
                    <span className="mt-0.5 block sm:hidden">
                      <PriorityChip
                        code={r.priority}
                        name={t(`priority.${r.priority}` as MessageKey)}
                      />
                    </span>
                  </td>
                  <td className="hidden max-w-[12rem] px-2 py-2 md:table-cell">
                    <span
                      className="block truncate"
                      title={local(r.categoryName, r.categoryNameMr)}
                    >
                      {local(r.categoryName, r.categoryNameMr)}
                    </span>
                  </td>
                  <td className="hidden px-2 py-2 sm:table-cell">
                    <PriorityChip
                      code={r.priority}
                      name={t(`priority.${r.priority}` as MessageKey)}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <DueChip dueAt={r.dueAt} overdue={r.isOverdue} now={now} />
                  </td>
                  <td className="hidden max-w-[9rem] px-4 py-2 sm:table-cell">
                    <span className="block truncate text-xs" title={r.assignedTo ?? undefined}>
                      {r.assignedTo ?? (
                        <span className="text-muted-foreground">{t('common.notAssigned')}</span>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Block>
  )
}
