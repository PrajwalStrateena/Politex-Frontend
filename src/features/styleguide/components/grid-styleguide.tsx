import { Copy, Pencil, Plus, PowerOff } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DataGrid, type BulkAction, type RowAction } from '@/components/data-grid'
import { Button } from '@/components/ui/button'
import { LanguageSwitcher } from '@/components/ui/language-switcher'
import { Panel } from '@/components/ui/panel'
import { can, ROLES, type Role } from '@/lib/permissions'
import { useSessionStore } from '@/store/session-store'
import {
  createDemoFetcher,
  demoColumns,
  demoOfficers,
  emptyFetcher,
  failingFetcher,
  neverResolves,
  type DemoOfficer,
} from '../data/demo-officers'

const rowActions = (row: DemoOfficer): RowAction<DemoOfficer>[] => [
  {
    key: 'edit',
    label: 'Edit',
    icon: <Pencil className="size-4" />,
    onClick: () => toast(`Edit ${row.code}`),
  },
  {
    key: 'duplicate',
    label: 'Duplicate',
    icon: <Copy className="size-4" />,
    onClick: () => toast(`Duplicate ${row.code}`),
  },
  {
    key: 'deactivate',
    label: 'Deactivate',
    icon: <PowerOff className="size-4" />,
    destructive: true,
    onClick: () => toast(`Deactivate ${row.code}`),
  },
]

const bulkActions: BulkAction<DemoOfficer>[] = [
  {
    key: 'deactivate',
    label: 'Deactivate',
    icon: <PowerOff className="size-3.5" />,
    destructive: true,
    onClick: (rows) => void toast(`Deactivate ${rows.length} rows`),
  },
]

const addButton = (
  <Button size="sm" className="h-8 px-2.5 text-xs" onClick={() => toast('Add officer')}>
    <Plus className="size-3.5" aria-hidden />
    Add officer
  </Button>
)

function Section({ title, code, children }: { title: string; code: string; children: ReactNode }) {
  return (
    <Panel title={title} code={code}>
      <div className="p-3">{children}</div>
    </Panel>
  )
}

/** Every DataGrid state on one page, with role, language and failure toggles. */
export function GridStyleguide() {
  const { t } = useTranslation('common')
  const { role, setRole } = useSessionStore()
  const [fail, setFail] = useState(false)
  const liveFetcher = useMemo(() => createDemoFetcher(() => fail), [fail])
  const selectedFetcher = useMemo(() => createDemoFetcher(() => false), [])

  const permissions = {
    reveal: can(role, 'pii.reveal'),
    export: can(role, 'masters.officer.export'),
  }
  const shared = {
    columns: demoColumns,
    rowId: (r: DemoOfficer) => r.id,
    rowLabel: (r: DemoOfficer) => `${r.code} ${r.name}`,
    rowActions,
    bulkActions,
    permissions,
    syncUrl: false,
    savedViews: false,
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Data grid styleguide</h1>
          <p className="text-sm text-muted-foreground">
            Development only. Every state of the reusable grid with sample data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5">
            {t('role')}
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="h-8 rounded-md border bg-card px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <LanguageSwitcher />
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              className="size-3.5 accent-primary"
              checked={fail}
              onChange={(e) => setFail(e.target.checked)}
            />
            Simulate API failure
          </label>
        </div>
      </div>

      <Section title="Live — URL state, saved views, export" code="LIVE">
        <DataGrid
          {...shared}
          id="officers"
          label="Officers"
          queryKey={['styleguide', 'officers', fail]}
          fetcher={liveFetcher}
          syncUrl
          savedViews
          onRowClick={(row) => toast(`Open ${row.code}`)}
          toolbarActions={addButton}
          initialState={{ sort: [{ id: 'code', desc: false }] }}
          empty={{ action: addButton }}
        />
      </Section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Section title="Loading" code="LOAD">
          <DataGrid
            {...shared}
            id="loading"
            label="Loading example"
            queryKey={['styleguide', 'loading']}
            fetcher={neverResolves}
          />
        </Section>
        <Section title="Empty with call to action" code="EMPT">
          <DataGrid
            {...shared}
            id="empty"
            label="Empty example"
            queryKey={['styleguide', 'empty']}
            fetcher={emptyFetcher}
            empty={{
              title: 'No officers yet',
              description: 'Add the first officer to start assigning complaints.',
              action: addButton,
            }}
          />
        </Section>
        <Section title="Error with retry" code="ERR">
          <DataGrid
            {...shared}
            id="error"
            label="Error example"
            queryKey={['styleguide', 'error']}
            fetcher={failingFetcher}
          />
        </Section>
        <Section title="Selected rows" code="SEL">
          <DataGrid
            {...shared}
            id="selected"
            label="Selection example"
            queryKey={['styleguide', 'selected']}
            fetcher={selectedFetcher}
            initialState={{
              pageSize: 10,
              rowSelection: Object.fromEntries(demoOfficers.slice(0, 3).map((o) => [o.id, true])),
            }}
          />
        </Section>
      </div>

      <p className="text-xs text-muted-foreground">MasterGrid states are added here in phase 2.</p>
    </div>
  )
}
