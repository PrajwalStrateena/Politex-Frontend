import { ChevronLeft, ChevronRight, ScrollText } from 'lucide-react'
import { useId } from 'react'
import { useSearchParams } from 'react-router'
import { usePermissions } from '@/api/authApi'
import { useAuditLog, useAuditOptions } from '@/api/privacyApi'
import { Button } from '@/components/ui/button'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDateTime, number } from '@/lib/format'

const PAGE_SIZE = 50

/** Plain words for the audit actions */
const ACTIONS: Record<string, string> = {
  INSERT: 'Added',
  UPDATE: 'Changed',
  DELETE: 'Deleted',
  IMPORT: 'Imported',
  EXPORT: 'Exported / opened',
  REVEAL: 'Showed contact',
  ERASE: 'Erased citizen data',
  ANONYMISE: 'Retention clean-up',
  LOGIN: 'Signed in',
  LOGIN_FAILED: 'Failed sign-in',
  LOGOUT: 'Signed out',
  PASSWORD_CHANGE: 'Changed password',
  PASSWORD_RESET: 'Reset password',
  DENIED: 'Refused',
}

/**
 * Who did what and when: every change, export, contact reveal and sign-in (dbo.audit_log). Filters are kept
 * in the link. Administrators only; the rows name records and fields, never citizen details.
 */
export function AuditPage() {
  const { can } = usePermissions()
  const ids = { action: useId(), table: useId(), key: useId(), from: useId(), to: useId() }
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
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
  const allowed = can('users.manage')
  const options = useAuditOptions(allowed)
  const list = useAuditLog(
    {
      action: get('action') || undefined,
      table: get('table') || undefined,
      key: get('key') || undefined,
      from: get('from') || undefined,
      to: get('to') || undefined,
      page,
      pageSize: PAGE_SIZE,
    },
    allowed,
  )

  if (!allowed) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Only administrators can see the audit log.
      </p>
    )
  }

  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <ScrollText className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit log</h1>
          <p className="text-sm text-muted-foreground">
            Every change, export, contact reveal and sign-in, with who, when and from which
            computer.
          </p>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5">
        <label htmlFor={ids.action} className="flex flex-col gap-1 text-xs font-medium">
          What
          <select
            id={ids.action}
            value={get('action')}
            onChange={(e) => set({ action: e.target.value })}
            className={inputClass}
          >
            <option value="">Everything</option>
            {options.data?.actions.map((a) => (
              <option key={a} value={a}>
                {ACTIONS[a] ?? a}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.table} className="flex flex-col gap-1 text-xs font-medium">
          On
          <select
            id={ids.table}
            value={get('table')}
            onChange={(e) => set({ table: e.target.value })}
            className={inputClass}
          >
            <option value="">Any record</option>
            {options.data?.tables.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.key} className="flex flex-col gap-1 text-xs font-medium">
          Ticket or record
          <input
            id={ids.key}
            type="search"
            value={get('key')}
            placeholder="CMP-0001"
            onChange={(e) => set({ key: e.target.value })}
            className={inputClass}
          />
        </label>
        <label htmlFor={ids.from} className="flex flex-col gap-1 text-xs font-medium">
          From
          <input
            id={ids.from}
            type="date"
            value={get('from')}
            onChange={(e) => set({ from: e.target.value })}
            className={inputClass}
          />
        </label>
        <label htmlFor={ids.to} className="flex flex-col gap-1 text-xs font-medium">
          To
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
        <header className="border-b px-4 py-2.5 text-sm font-medium" aria-live="polite">
          {number.format(total)} entr{total === 1 ? 'y' : 'ies'}
        </header>
        {list.isPending ? (
          <p className="p-4 text-sm text-muted-foreground">Loading…</p>
        ) : list.isError ? (
          <p role="alert" className="p-4 text-sm text-critical">
            {list.error.message}
          </p>
        ) : list.data.items.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Nothing recorded for these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-2 py-2 font-medium">Who</th>
                  <th className="px-2 py-2 font-medium">What</th>
                  <th className="px-2 py-2 font-medium">Record</th>
                  <th className="px-2 py-2 font-medium">Details</th>
                  <th className="px-4 py-2 font-medium">Computer</th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((e) => (
                  <tr key={e.id} className="border-b align-top last:border-0">
                    <td className="px-4 py-2 whitespace-nowrap tabular-nums">
                      {formatDateTime(e.at)}
                    </td>
                    <td className="px-2 py-2">{e.userName ?? e.userCode ?? '—'}</td>
                    <td
                      className={
                        e.action === 'DENIED' || e.action === 'LOGIN_FAILED'
                          ? 'px-2 py-2 text-critical'
                          : 'px-2 py-2'
                      }
                    >
                      {ACTIONS[e.action] ?? e.action}
                    </td>
                    <td className="px-2 py-2">
                      <span className="text-xs text-muted-foreground">{e.table}</span>{' '}
                      <span className="font-mono text-xs">{e.key}</span>
                    </td>
                    <td className="max-w-[24rem] px-2 py-2 text-xs break-words">{e.note ?? ''}</td>
                    <td className="px-4 py-2 font-mono text-xs text-muted-foreground">
                      {e.ip ?? ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <footer className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-sm">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => set({ page: String(page - 1) })}
            >
              <ChevronLeft className="size-4" aria-hidden /> Newer
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {page + 1} of {pages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= pages}
              onClick={() => set({ page: String(page + 1) })}
            >
              Older <ChevronRight className="size-4" aria-hidden />
            </Button>
          </footer>
        )}
      </section>
    </div>
  )
}
