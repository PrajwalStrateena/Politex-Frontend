import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Home,
  MapPin,
  Phone,
  UsersRound,
} from 'lucide-react'
import { Fragment, useId, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import {
  familiesService,
  useFamilies,
  useFamily,
  useFamilyLocalities,
  useFamilySummary,
  type Family,
  type FamilyCircle,
  type FamilyKind,
  type FamilyParams,
  type FamilySort,
  type FamilySummary,
  type FamilyVillage,
} from '@/api/familiesApi'
import { auditService } from '@/api/privacyApi'
import { constituency } from '@/api/referenceApi'
import { BarList } from '@/components/charts/bar-list'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { StatTile } from '@/components/ui/stat-tile'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { downloadCsv, toCsv } from '@/lib/csv'
import { formatDateTime, number } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50
/** Rows per request when exporting (the API's maximum) */
const EXPORT_CHUNK = 200

type Kind = Exclude<FamilyKind, 'unknown'>
/**
 * What the export's "family" really is, by member count (the API's KINDS). Colours are categorical slots 1–4;
 * every use shows the name beside the colour.
 */
const KINDS: Record<Kind, { label: string; range: string; meaning: string; colour: string }> = {
  household: {
    label: 'Households',
    range: '2–10 people',
    meaning: 'Real families. The unit for door-to-door visits and family meetings.',
    colour: 'var(--color-series-1)',
  },
  single: {
    label: 'Single voters',
    range: '1 person',
    meaning: 'Usually a voter the software did not link to a family. Reach them one by one.',
    colour: 'var(--color-series-2)',
  },
  large: {
    label: 'Large groups',
    range: '11–50 people',
    meaning: 'A joint family or one building. Check on the ground before counting it as one house.',
    colour: 'var(--color-series-3)',
  },
  block: {
    label: 'Address blocks',
    range: '51+ people',
    meaning:
      'Not a family: the software put a whole address or locality under one name. Split them by house before planning.',
    colour: 'var(--color-series-4)',
  },
}
const KIND_ORDER = Object.keys(KINDS) as Kind[]

const TABS = [
  ['overview', 'Overview'],
  ['villages', 'Villages'],
  ['families', 'Family list'],
] as const
type Tab = (typeof TABS)[number][0]

const pct = (part: number, whole: number) => (whole ? `${((100 * part) / whole).toFixed(1)}%` : '—')
const parts = (v: { partFrom: number | null; partTo: number | null }) =>
  v.partFrom === null
    ? '—'
    : v.partTo === null || v.partTo === v.partFrom
      ? String(v.partFrom)
      : `${v.partFrom}–${v.partTo}`

const indiaToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)

/** Every family matching the filters (all pages) as a CSV download; recorded in the audit log. */
async function exportCsv(filters: Omit<FamilyParams, 'page' | 'pageSize'>) {
  const items: Family[] = []
  for (let page = 0; ; page++) {
    const chunk = await familiesService.list({ ...filters, page, pageSize: EXPORT_CHUNK })
    items.push(...chunk.items)
    if (items.length >= chunk.total || chunk.items.length === 0) break
  }
  const rows: unknown[][] = [
    [
      'Family ID',
      'Head of family',
      'Mobile',
      'Village',
      'Village (export)',
      'Locality',
      'Address',
      'Polling stations',
      'Type',
      'Members',
      'Male',
      'Female',
    ],
    ...items.map((f) => [
      f.id,
      f.head,
      f.mobile,
      f.village,
      f.villageRaw,
      f.locality,
      f.address,
      parts(f),
      f.kind === 'unknown' ? '' : KINDS[f.kind].label,
      f.members,
      f.male,
      f.female,
    ]),
  ]
  downloadCsv(`families-${indiaToday()}`, toCsv(rows))
  const note = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
  await auditService.recordExport('families', items.length, note || undefined)
  return items.length
}

/**
 * Families: the family list exported by the office's voter software, grouped by village, revenue circle and
 * polling station, with the list itself (heads of family, masked mobiles) to filter and export.
 * Campaign data: only roles with campaign.view; every page of names is in the audit log.
 */
export function FamiliesPage() {
  const { can } = usePermissions()
  const allowed = can('campaign.view')
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab | null) ?? 'overview'
  const summary = useFamilySummary(allowed)

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }
  /** Open the family list with these filters */
  const showFamilies = (filters: Record<string, string>) =>
    setParams(new URLSearchParams({ tab: 'families', ...filters }), { replace: true })

  if (!allowed)
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Your role does not allow seeing family data. Ask the MLA or PA.
      </p>
    )

  const s = summary.data
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <UsersRound className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Families</h1>
          <p className="text-sm text-muted-foreground">
            The family list from the voter software, by village, locality and type of family.
            Campaign data: kept apart from complaints.
          </p>
        </div>
      </div>

      {summary.isError ? (
        <p role="alert" className="text-sm text-critical">
          Could not load families. {summary.error.message}
        </p>
      ) : !s ? (
        <Loader />
      ) : s.families === 0 ? (
        <Panel title="No family list loaded yet">
          <p className="p-4 text-sm">
            Load the family export of the voter software from the server:{' '}
            <code>python -m app.cli import-families families_flat.csv</code>
          </p>
        </Panel>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatTile
              label="People"
              value={number.format(s.people)}
              unit={`${pct(s.female, s.people)} women`}
              icon={UsersRound}
            />
            <StatTile
              label="Real households"
              value={number.format(s.households)}
              unit={`${number.format(s.householdPeople)} people`}
              icon={Home}
            />
            <StatTile
              label="Villages · localities"
              value={`${number.format(s.villageCount)} · ${number.format(s.localityCount)}`}
              unit="vasti, wadi, mala, gaothan"
              icon={MapPin}
            />
            <StatTile
              label="Heads with a mobile"
              value={number.format(s.withMobile)}
              unit={`${pct(s.withMobile, s.families)} of ${number.format(s.families)} records`}
              icon={Phone}
            />
            <StatTile
              label="People with no village"
              value={number.format(s.noVillagePeople)}
              unit={`people · ${pct(s.noVillagePeople, s.people)}`}
              icon={AlertTriangle}
            />
          </div>

          <nav aria-label="Families sections" className="flex gap-1 border-b">
            {TABS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-current={tab === value ? 'page' : undefined}
                onClick={() => setParams(new URLSearchParams({ tab: value }), { replace: true })}
                className={cn(
                  '-mb-px border-b-2 px-4 py-2 text-sm',
                  tab === value
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </nav>

          {tab === 'overview' && <Overview s={s} onShow={showFamilies} />}
          {tab === 'villages' && <Villages s={s} onShow={showFamilies} />}
          {tab === 'families' && <FamilyList s={s} params={params} set={set} />}

          <p className="text-xs text-muted-foreground">
            Source: {s.sourceFile ?? 'family export'} from the voter software (“MLABO Voter Address
            Family” report)
            {s.loadedAt ? `, loaded ${formatDateTime(s.loadedAt)}` : ''}. Villages matched to the AC{' '}
            {constituency()?.acNumber} village list; polling stations from the Collector’s map. ZP
            gat, PS gan and council ward splits need the SEC delimitation list.
          </p>
        </>
      )}
    </div>
  )
}

function Overview({
  s,
  onShow,
}: {
  s: FamilySummary
  onShow: (f: Record<string, string>) => void
}) {
  const placed = s.families - s.noVillage
  const top = [...s.villages].sort((a, b) => b.households - a.households).slice(0, 10)
  return (
    <div className="flex flex-col gap-4">
      <KindBreakdown s={s} onShow={onShow} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Families by revenue circle" code="MANDAL">
          <CircleBars circles={s.circles} onShow={onShow} />
        </Panel>

        <Panel title="Villages with most households" code="TOP">
          <BarList
            items={top.map((v) => ({
              label: v.name,
              value: v.households,
              detail: `households · ${number.format(v.people)} people · ${v.localities} localities · polling stations ${parts(v)}`,
            }))}
            formatValue={(v) => number.format(v)}
          />
        </Panel>
      </div>

      <Panel title="Data quality" code="CHECK">
        <div className="grid gap-x-8 md:grid-cols-2">
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 p-4 text-sm">
            <dt className="text-muted-foreground">Records placed in a village</dt>
            <dd className="text-right tabular-nums">
              {number.format(placed)}{' '}
              <span className="text-xs text-muted-foreground">{pct(placed, s.families)}</span>
            </dd>
            <dt className="text-muted-foreground">Records whose address names a locality</dt>
            <dd className="text-right tabular-nums">
              {number.format(s.withLocality)}{' '}
              <span className="text-xs text-muted-foreground">
                {pct(s.withLocality, s.families)}
              </span>
            </dd>
            <dt className="text-muted-foreground">Member counts blank in the export</dt>
            <dd className="text-right tabular-nums">{number.format(s.uncounted)}</dd>
            <dt className="text-muted-foreground">Heads without a mobile</dt>
            <dd className="text-right tabular-nums">
              {number.format(s.families - s.withMobile)}{' '}
              <button
                type="button"
                className="text-xs underline"
                onClick={() => onShow({ mobile: 'no' })}
              >
                list
              </button>
            </dd>
          </dl>
          <div className="border-t px-4 py-3 text-sm md:border-t-0 md:border-l">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Export village names that match no village ({number.format(s.noVillage)} records,{' '}
              {number.format(s.noVillagePeople)} people)
            </p>
            <ul className="flex flex-col gap-1">
              {s.unmatched.map((u) => (
                <li key={u.village} className="flex justify-between gap-2">
                  <span className="truncate font-mono text-xs">{u.village}</span>
                  <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                    {number.format(u.families)} records · {number.format(u.people)} people
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              “OTHER” is what the voter software itself shows when no village was entered. Fix it
              there and export again to place these people.
            </p>
            <button
              type="button"
              className="mt-2 text-xs underline"
              onClick={() => onShow({ village: 'NONE' })}
            >
              List records with no village
            </button>
          </div>
        </div>
      </Panel>
    </div>
  )
}

/**
 * The headline: what the export's "families" really are. One bar of people split by kind (hover a segment for
 * its numbers, click to list it), then a card per kind with what it means for field work.
 */
function KindBreakdown({
  s,
  onShow,
}: {
  s: FamilySummary
  onShow: (f: Record<string, string>) => void
}) {
  const [hover, setHover] = useState<Kind | null>(null)
  const kinds = KIND_ORDER.map((k) => ({
    ...(s.kinds.find((x) => x.kind === k) ?? { families: 0, people: 0, withMobile: 0 }),
    kind: k,
  }))
  const block = kinds.find((k) => k.kind === 'block')!
  const household = kinds.find((k) => k.kind === 'household')!
  const shown = hover ? kinds.find((k) => k.kind === hover)! : null
  return (
    <Panel title={`What the ${number.format(s.families)} records really are`} code="TYPE">
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm">
          <b>
            {pct(block.people, s.people)} of people sit in {number.format(block.families)} address
            blocks
          </b>
          , not in families. Real households of 2–10 people cover{' '}
          <b>{pct(household.people, s.people)}</b> ({number.format(household.people)} people in{' '}
          {number.format(household.families)} households).
        </p>

        <div className="relative">
          <div className="flex h-7 w-full gap-0.5">
            {kinds
              .filter((k) => k.people > 0)
              .map((k, i, all) => (
                <button
                  key={k.kind}
                  type="button"
                  aria-label={`List ${KINDS[k.kind].label.toLowerCase()}`}
                  onClick={() => onShow({ kind: k.kind })}
                  onPointerEnter={() => setHover(k.kind)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(k.kind)}
                  onBlur={() => setHover(null)}
                  className={cn(
                    'h-full min-w-1 transition-opacity',
                    i === 0 && 'rounded-l',
                    i === all.length - 1 && 'rounded-r',
                    hover && hover !== k.kind && 'opacity-40',
                  )}
                  style={{ flexGrow: k.people, flexBasis: 0, background: KINDS[k.kind].colour }}
                />
              ))}
          </div>
          {shown && (
            <span className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 rounded-md border bg-card px-2 py-1 text-xs whitespace-nowrap shadow-lg">
              {KINDS[shown.kind].label}:{' '}
              <b className="tabular-nums">{pct(shown.people, s.people)}</b> of people ·{' '}
              {number.format(shown.people)} people · {number.format(shown.families)} records
            </span>
          )}
          <p className="mt-1 text-xs text-muted-foreground">Share of people</p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kinds.map((k) => (
            <li
              key={k.kind}
              className={cn(
                'flex flex-col gap-1.5 rounded-lg border p-3 transition-colors',
                hover === k.kind && 'bg-muted/50',
              )}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span
                  className="size-3 shrink-0 rounded-sm"
                  style={{ background: KINDS[k.kind].colour }}
                  aria-hidden
                />
                {KINDS[k.kind].label}
                <span className="text-xs font-normal text-muted-foreground">
                  {KINDS[k.kind].range}
                </span>
              </span>
              <span className="text-2xl font-semibold tabular-nums">
                {number.format(k.families)}
                <span className="ml-1 text-xs font-normal text-muted-foreground">records</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {number.format(k.people)} people · {pct(k.people, s.people)} of all ·{' '}
                {number.format(k.withMobile)} with a mobile
              </span>
              <span className="text-xs">{KINDS[k.kind].meaning}</span>
              <button
                type="button"
                onClick={() => onShow({ kind: k.kind })}
                className="mt-auto self-start text-xs font-medium underline"
              >
                List them
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

/** One bar per revenue circle, in the circle's colour from the Collector's map (the same as the Voter map). */
function CircleBars({
  circles,
  onShow,
}: {
  circles: FamilyCircle[]
  onShow: (f: Record<string, string>) => void
}) {
  const { language } = useLanguage()
  const [hover, setHover] = useState<string | null>(null)
  const max = Math.max(1, ...circles.map((c) => c.families))
  return (
    <ul className="flex flex-col gap-1 p-3">
      {circles.map((c) => (
        <li key={c.code} className="relative">
          <button
            type="button"
            onClick={() => onShow({ circle: c.code })}
            onPointerEnter={() => setHover(c.code)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(c.code)}
            onBlur={() => setHover(null)}
            className="grid w-full grid-cols-[8.5rem_1fr] items-center gap-3 rounded px-1 py-1 text-left text-xs hover:bg-muted/50"
          >
            <span className="truncate text-muted-foreground">
              {(language === 'mr' && c.nameMr) || c.name}
            </span>
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  'h-3 rounded-r border border-black/20 transition-opacity',
                  hover && hover !== c.code && 'opacity-40',
                )}
                style={{ width: `${(c.families / max) * 80}%`, background: c.colour }}
              />
              <span className="font-semibold tabular-nums">{number.format(c.families)}</span>
            </span>
          </button>
          {hover === c.code && (
            <span className="pointer-events-none absolute -top-7 right-0 z-10 rounded-md border bg-card px-2 py-1 text-xs whitespace-nowrap shadow-lg">
              {c.name}: <b className="tabular-nums">{number.format(c.families)}</b> families ·{' '}
              {number.format(c.people)} people · {c.villages} villages
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

type VillageSort = 'households' | 'people' | 'name' | 'parts' | 'mobile' | 'blocks' | 'localities'

const COLUMNS = 8

function Villages({
  s,
  onShow,
}: {
  s: FamilySummary
  onShow: (f: Record<string, string>) => void
}) {
  const { language } = useLanguage()
  const [filter, setFilter] = useState('')
  const [circle, setCircle] = useState('')
  const [sort, setSort] = useState<VillageSort>('households')
  const [open, setOpen] = useState<string | null>(null)
  const colourOf = useMemo(() => new Map(s.circles.map((c) => [c.code, c.colour])), [s.circles])
  const nameOf = (v: FamilyVillage) => (language === 'mr' && v.nameMr) || v.name
  const value: Record<VillageSort, (v: FamilyVillage) => number | string> = {
    households: (v) => -v.households,
    people: (v) => -v.people,
    name: (v) => v.name,
    parts: (v) => v.partFrom ?? 9999,
    mobile: (v) => -(v.withMobile / (v.families || 1)),
    blocks: (v) => -(v.blockPeople / (v.people || 1)),
    localities: (v) => -v.localities,
  }
  const rows = s.villages
    .filter((v) => !circle || v.circle === circle)
    .filter((v) => {
      const f = filter.trim().toLowerCase()
      return !f || v.name.toLowerCase().includes(f) || (v.nameMr ?? '').includes(f)
    })
    .sort((a, b) => {
      const x = value[sort](a)
      const y = value[sort](b)
      return x < y ? -1 : x > y ? 1 : 0
    })
  const head = (key: VillageSort, label: string, right = true) => (
    <th className={cn('px-3 py-2 font-medium', right && 'text-right')}>
      <button
        type="button"
        onClick={() => setSort(key)}
        className={cn('hover:text-foreground', sort === key && 'font-semibold text-foreground')}
        aria-pressed={sort === key}
      >
        {label}
        {sort === key ? ' ▾' : ''}
      </button>
    </th>
  )
  const toggle = (code: string) => setOpen((o) => (o === code ? null : code))

  return (
    <Panel
      title={`${rows.length} villages`}
      code="VIL"
      action={
        <div className="flex gap-2">
          <select
            aria-label="Revenue circle"
            className={`${inputClass} h-7 w-40 text-xs`}
            value={circle}
            onChange={(e) => setCircle(e.target.value)}
          >
            <option value="">Every circle</option>
            {s.circles.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="search"
            aria-label="Find a village"
            placeholder="Find a village"
            className={`${inputClass} h-7 w-40 text-xs`}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      }
    >
      <div className="max-h-[40rem] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted text-xs text-muted-foreground">
            <tr className="border-b text-left">
              {head('name', 'Village', false)}
              {head('parts', 'Polling stations')}
              {head('households', 'Households')}
              <th className="px-3 py-2 text-right font-medium">Single voters</th>
              {head('blocks', 'In address blocks')}
              {head('people', 'People')}
              {head('localities', 'Localities')}
              {head('mobile', 'With mobile')}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((v) => (
              <Fragment key={v.code}>
                <tr className={cn('hover:bg-muted/50', open === v.code && 'bg-muted/40')}>
                  <td className="px-3 py-1.5">
                    <span className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggle(v.code)}
                        aria-expanded={open === v.code}
                        aria-label={`${open === v.code ? 'Hide' : 'Show'} the localities of ${v.name}`}
                        className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <ChevronDown
                          className={cn(
                            'size-4 transition-transform',
                            open !== v.code && '-rotate-90',
                          )}
                          aria-hidden
                        />
                      </button>
                      <span
                        className="size-3 shrink-0 rounded-sm border border-black/20"
                        style={{
                          background: (v.circle && colourOf.get(v.circle)) || 'transparent',
                        }}
                        aria-hidden
                      />
                      <button
                        type="button"
                        onClick={() => toggle(v.code)}
                        className="text-left font-medium hover:underline"
                      >
                        {nameOf(v)}
                      </button>
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-right text-muted-foreground tabular-nums">
                    {parts(v)}
                  </td>
                  <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                    {number.format(v.households)}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{number.format(v.single)}</td>
                  <td className="px-3 py-1.5 text-right text-muted-foreground tabular-nums">
                    {pct(v.blockPeople, v.people)}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{number.format(v.people)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{v.localities}</td>
                  <td className="px-3 py-1.5 text-right text-muted-foreground tabular-nums">
                    {pct(v.withMobile, v.families)}
                  </td>
                </tr>
                {open === v.code && (
                  <LocalityRows village={v.code} villageName={nameOf(v)} onShow={onShow} />
                )}
              </Fragment>
            ))}
            {!circle && !filter && s.noVillage > 0 && (
              <Fragment>
                <tr className={cn('hover:bg-muted/50', open === 'NONE' && 'bg-muted/40')}>
                  <td colSpan={5} className="px-3 py-1.5">
                    <button
                      type="button"
                      onClick={() => toggle('NONE')}
                      aria-expanded={open === 'NONE'}
                      className="flex items-center gap-1.5 text-left text-muted-foreground italic hover:underline"
                    >
                      <ChevronDown
                        className={cn(
                          'size-4 transition-transform',
                          open !== 'NONE' && '-rotate-90',
                        )}
                        aria-hidden
                      />
                      No village in the export
                    </button>
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {number.format(s.noVillagePeople)}
                  </td>
                  <td colSpan={2} className="px-3 py-1.5 text-right text-muted-foreground">
                    —
                  </td>
                </tr>
                {open === 'NONE' && (
                  <LocalityRows village="NONE" villageName="no village" onShow={onShow} />
                )}
              </Fragment>
            )}
          </tbody>
        </table>
      </div>
      <p className="border-t px-3 py-2 text-xs text-muted-foreground">
        Open a village to see its localities: the vasti, wadi, mala or gaothan read from each head’s
        address. “In address blocks” is the share of people the software put under one name per
        address; the higher it is, the less the family counts can be trusted. Colours are the
        revenue circles of the{' '}
        <Link to="/voter-map" className="underline">
          Voter map
        </Link>
        .
      </p>
    </Panel>
  )
}

/** The localities of one village as rows under it, each a link to its families. */
function LocalityRows({
  village,
  villageName,
  onShow,
}: {
  village: string
  villageName: string
  onShow: (f: Record<string, string>) => void
}) {
  const localities = useFamilyLocalities(village)
  const cell = 'px-3 py-1 text-right tabular-nums'
  if (localities.isError)
    return (
      <tr>
        <td colSpan={COLUMNS} className="px-10 py-2 text-xs text-critical">
          Could not load the localities. {localities.error.message}
        </td>
      </tr>
    )
  if (!localities.data)
    return (
      <tr>
        <td colSpan={COLUMNS} className="px-10 py-2 text-xs text-muted-foreground">
          Loading localities…
        </td>
      </tr>
    )
  return (
    <>
      {localities.data.map((l) => (
        <tr key={l.name ?? 'NONE'} className="bg-muted/20 text-xs hover:bg-muted/50">
          <td className="py-1 pr-3 pl-12">
            <button
              type="button"
              onClick={() => onShow({ village, locality: l.name ?? 'NONE' })}
              className={cn(
                'flex items-center gap-1.5 text-left hover:underline',
                l.name === null && 'text-muted-foreground italic',
              )}
              title={`List the families of ${l.name ?? 'no locality'} in ${villageName}`}
            >
              <MapPin className="size-3 shrink-0 text-muted-foreground" aria-hidden />
              {l.name ?? 'No locality in the address'}
            </button>
          </td>
          <td className={cn(cell, 'text-muted-foreground')}>—</td>
          <td className={cn(cell, 'font-semibold')}>{number.format(l.households)}</td>
          <td className={cell}>{number.format(l.single)}</td>
          <td className={cn(cell, 'text-muted-foreground')}>
            {l.blockPeople ? pct(l.blockPeople, l.people) : '—'}
          </td>
          <td className={cell}>{number.format(l.people)}</td>
          <td className={cn(cell, 'text-muted-foreground')}>—</td>
          <td className={cn(cell, 'text-muted-foreground')}>{pct(l.withMobile, l.families)}</td>
        </tr>
      ))}
    </>
  )
}

function FamilyList({
  s,
  params,
  set,
}: {
  s: FamilySummary
  params: URLSearchParams
  set: (changes: Record<string, string | null>) => void
}) {
  const { language } = useLanguage()
  const ids = {
    search: useId(),
    village: useId(),
    circle: useId(),
    locality: useId(),
    kind: useId(),
    size: useId(),
    mobile: useId(),
    sort: useId(),
  }
  const get = (key: string) => params.get(key) ?? ''
  const page = Number(get('page')) || 0
  const filters = {
    search: get('search') || undefined,
    village: get('village') || undefined,
    circle: get('circle') || undefined,
    locality: get('locality') || undefined,
    kind: (get('kind') || undefined) as FamilyParams['kind'],
    size: get('size') || undefined,
    mobile: (get('mobile') || undefined) as FamilyParams['mobile'],
    sort: (get('sort') || 'members') as FamilySort,
  }
  const list = useFamilies({ ...filters, page, pageSize: PAGE_SIZE })
  const localities = useFamilyLocalities(filters.village ?? null)
  const [exporting, setExporting] = useState(false)
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const villages = useMemo(
    () => [...s.villages].sort((a, b) => a.name.localeCompare(b.name)),
    [s.villages],
  )
  const colourOf = useMemo(() => new Map(s.circles.map((c) => [c.code, c.colour])), [s.circles])

  const onExport = async () => {
    setExporting(true)
    try {
      const count = await exportCsv(filters)
      toast.success(`Exported ${number.format(count)} families`)
    } catch (error) {
      toast.error(`Export failed. ${error instanceof Error ? error.message : ''}`)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          // Search on Enter, not per key: each page of names is a line in the audit log
          e.preventDefault()
          const value = new FormData(e.currentTarget).get('search')
          set({ search: String(value ?? '').trim() || null })
        }}
      >
        <label htmlFor={ids.search} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Search
          <input
            id={ids.search}
            type="search"
            name="search"
            placeholder="Head of family, family ID or address"
            className={`${inputClass} w-56`}
            defaultValue={get('search')}
            key={get('search')}
          />
        </label>
        <label htmlFor={ids.village} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Village
          <select
            id={ids.village}
            className={`${inputClass} w-48`}
            value={get('village')}
            onChange={(e) => set({ village: e.target.value || null, locality: null })}
          >
            <option value="">Every village</option>
            <option value="NONE">No village in the export</option>
            {villages.map((v) => (
              <option key={v.code} value={v.code}>
                {(language === 'mr' && v.nameMr) || v.name}
              </option>
            ))}
          </select>
        </label>
        {filters.village && (
          <label
            htmlFor={ids.locality}
            className="flex flex-col gap-1 text-xs text-muted-foreground"
          >
            Locality
            <select
              id={ids.locality}
              className={`${inputClass} w-48`}
              value={get('locality')}
              onChange={(e) => set({ locality: e.target.value || null })}
            >
              <option value="">Every locality</option>
              {localities.data?.map((l) => (
                <option key={l.name ?? 'NONE'} value={l.name ?? 'NONE'}>
                  {l.name ?? 'No locality in the address'} ({number.format(l.families)})
                </option>
              ))}
            </select>
          </label>
        )}
        <label htmlFor={ids.circle} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Revenue circle
          <select
            id={ids.circle}
            className={`${inputClass} w-40`}
            value={get('circle')}
            onChange={(e) => set({ circle: e.target.value || null })}
          >
            <option value="">Every circle</option>
            {s.circles.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.kind} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Type
          <select
            id={ids.kind}
            className={`${inputClass} w-40`}
            value={get('kind')}
            onChange={(e) => set({ kind: e.target.value || null, size: null })}
          >
            <option value="">Every type</option>
            {KIND_ORDER.map((k) => (
              <option key={k} value={k}>
                {KINDS[k].label} ({KINDS[k].range})
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.mobile} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Mobile
          <select
            id={ids.mobile}
            className={`${inputClass} w-32`}
            value={get('mobile')}
            onChange={(e) => set({ mobile: e.target.value || null })}
          >
            <option value="">Any</option>
            <option value="yes">Has a mobile</option>
            <option value="no">No mobile</option>
          </select>
        </label>
        <label htmlFor={ids.sort} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Sort by
          <select
            id={ids.sort}
            className={`${inputClass} w-36`}
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value === 'members' ? null : e.target.value })}
          >
            <option value="members">Most members</option>
            <option value="name">Head of family</option>
            <option value="village">Village</option>
            <option value="locality">Locality</option>
            <option value="id">Family ID</option>
          </select>
        </label>
        <Button type="submit" variant="outline">
          Search
        </Button>
        {Object.entries(filters).some(([k, v]) => k !== 'sort' && v) && (
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              set({
                search: null,
                village: null,
                circle: null,
                locality: null,
                kind: null,
                size: null,
                mobile: null,
                sort: null,
              })
            }
          >
            Clear
          </Button>
        )}
        <span className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
          {list.data ? `${number.format(total)} families` : ''}
          <Button
            loading={exporting}
            type="button"
            variant="outline"
            disabled={exporting || total === 0}
            onClick={() => void onExport()}
          >
            {!exporting && <Download className="size-4" aria-hidden />}{' '}
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
        </span>
      </form>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="px-4 py-2.5 font-medium">Family ID</th>
              <th className="px-4 py-2.5 font-medium">Head of family</th>
              <th className="px-4 py-2.5 font-medium">Mobile</th>
              <th className="px-4 py-2.5 font-medium">Village · locality</th>
              <th className="px-4 py-2.5 text-right font-medium">Polling stations</th>
              <th className="px-4 py-2.5 font-medium">Type</th>
              <th className="px-4 py-2.5 text-right font-medium">Members</th>
              <th className="px-4 py-2.5 text-right font-medium">Male / Female</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.isError ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center">
                  Could not load families. {list.error.message}
                </td>
              </tr>
            ) : list.data?.items.length ? (
              list.data.items.map((f) => (
                <tr key={f.id} className="hover:bg-muted/50">
                  <td className="px-4 py-2 font-mono text-xs whitespace-nowrap">{f.id}</td>
                  <td className="px-4 py-2">
                    <button
                      type="button"
                      onClick={() => set({ family: f.id, page: get('page') || null })}
                      className="text-left font-medium text-primary hover:underline"
                    >
                      {f.head}
                    </button>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs whitespace-nowrap tabular-nums">
                    {f.mobile ?? '—'}
                  </td>
                  <td className="px-4 py-2">
                    {f.village ? (
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-sm border border-black/20"
                          style={{
                            background: (f.circle && colourOf.get(f.circle)) || 'transparent',
                          }}
                          aria-hidden
                        />
                        {(language === 'mr' && f.villageMr) || f.village}
                      </span>
                    ) : (
                      <span className="text-muted-foreground italic">
                        {f.villageRaw?.startsWith('(UNRESOLVED')
                          ? 'none'
                          : (f.villageRaw ?? 'none')}
                      </span>
                    )}
                    {f.locality && (
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" aria-hidden />
                        {f.locality}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right text-muted-foreground tabular-nums">
                    {parts(f)}
                  </td>
                  <td className="px-4 py-2">
                    <KindTag kind={f.kind} />
                  </td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums">
                    {f.members === null ? (
                      <span className="font-normal text-muted-foreground">—</span>
                    ) : (
                      number.format(f.members)
                    )}
                  </td>
                  <td className="px-4 py-2 text-right text-muted-foreground tabular-nums">
                    {f.male ?? '—'} / {f.female ?? '—'}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  {list.isPending ? <Loader variant="inline" /> : 'No families match.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => set({ page: String(page - 1) })}
          >
            <ChevronLeft className="size-4" aria-hidden /> Previous
          </Button>
          <span className="text-muted-foreground">
            Page {number.format(page + 1)} of {number.format(pages)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= pages}
            onClick={() => set({ page: String(page + 1) })}
          >
            Next <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}

      <FamilyDialog
        id={get('family') || null}
        colourOf={colourOf}
        onOpen={(id) => set({ family: id, page: get('page') || null })}
        onShowSurname={(surname, village) =>
          set({ family: null, search: surname, village, size: null, circle: null, mobile: null })
        }
        onClose={() => set({ family: null, page: get('page') || null })}
      />
    </div>
  )
}

/** The family's type: its colour swatch and name, with what it means on hover. */
function KindTag({ kind }: { kind: FamilyKind }) {
  if (kind === 'unknown') return <span className="text-xs text-muted-foreground">—</span>
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap"
      title={KINDS[kind].meaning}
    >
      <span
        className="size-2.5 shrink-0 rounded-sm"
        style={{ background: KINDS[kind].colour }}
        aria-hidden
      />
      {KINDS[kind].label.replace(/s$/, '')}
    </span>
  )
}

/** One family: what the export holds about it, and the families linked to it by mobile or surname. */
function FamilyDialog({
  id,
  colourOf,
  onOpen,
  onShowSurname,
  onClose,
}: {
  id: string | null
  colourOf: Map<string, string>
  onOpen: (id: string) => void
  onShowSurname: (surname: string, village: string) => void
  onClose: () => void
}) {
  const { language } = useLanguage()
  const family = useFamily(id)
  const f = family.data
  const villageOf = (x: Family) =>
    x.village ? (language === 'mr' && x.villageMr) || x.village : 'No village in the export'

  return (
    <Dialog
      open={id !== null}
      onClose={onClose}
      size="lg"
      title={f ? f.head : 'Family'}
      description={id ? `Family ${id}` : undefined}
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {family.isError ? (
        <p className="text-sm text-critical">Could not load the family. {family.error.message}</p>
      ) : !f ? (
        <Loader />
      ) : (
        <div className="flex flex-col gap-4 text-sm">
          <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2">
            <dt className="text-muted-foreground">Head of family</dt>
            <dd className="font-medium">{f.head}</dd>
            <dt className="text-muted-foreground">Mobile</dt>
            <dd className="font-mono text-xs tabular-nums">{f.mobile ?? 'none in the export'}</dd>
            <dt className="text-muted-foreground">Village</dt>
            <dd className="flex flex-wrap items-center gap-2">
              {f.circle && (
                <span
                  className="size-3 shrink-0 rounded-sm border border-black/20"
                  style={{ background: colourOf.get(f.circle) }}
                  aria-hidden
                />
              )}
              {villageOf(f)}
              {f.villageRaw &&
                f.village &&
                f.villageRaw.toUpperCase() !== f.village.toUpperCase() && (
                  <span className="text-xs text-muted-foreground">(export: {f.villageRaw})</span>
                )}
            </dd>
            <dt className="text-muted-foreground">Locality</dt>
            <dd>
              {f.locality ?? <span className="text-muted-foreground">none in the address</span>}
            </dd>
            <dt className="text-muted-foreground">Address</dt>
            <dd className="text-xs">{f.address ?? 'none in the export'}</dd>
            <dt className="text-muted-foreground">Type</dt>
            <dd>
              <KindTag kind={f.kind} />
            </dd>
            <dt className="text-muted-foreground">Polling stations</dt>
            <dd className="tabular-nums">
              {parts(f)}
              {f.geoCode && (
                <Link to="/voter-map" className="ml-2 text-xs underline">
                  on the map
                </Link>
              )}
            </dd>
          </dl>

          <section aria-label="Members" className="rounded-lg border">
            <div className="grid grid-cols-3 divide-x text-center">
              {(
                [
                  ['Members', f.members],
                  ['Male', f.male],
                  ['Female', f.female],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="px-3 py-2.5">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-xl font-semibold tabular-nums">
                    {value === null ? '—' : number.format(value)}
                  </p>
                </div>
              ))}
            </div>
            {(f.kind === 'block' || f.kind === 'large') && (
              <p className="flex items-start gap-2 border-t bg-warning/10 px-3 py-2 text-xs">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                {number.format(f.members ?? 0)} members. {KINDS[f.kind].meaning}
              </p>
            )}
            <p className="border-t px-3 py-2 text-xs text-muted-foreground">
              The family export lists only the head and member counts, not each member. Member names
              appear here once the voter-level export (with the family ID on every voter) is loaded.
            </p>
          </section>

          <RelatedFamilies
            title="Same mobile number: likely one household"
            families={f.sameMobile}
            villageOf={villageOf}
            onOpen={onOpen}
            empty={f.mobile ? 'No other family has this number.' : null}
          />
          <RelatedFamilies
            title={`Same surname (${f.surname}) in ${villageOf(f)}: possibly related`}
            families={f.sameSurname}
            villageOf={villageOf}
            onOpen={onOpen}
            empty={f.geoCode ? 'No other family here has this surname.' : null}
            more={
              f.sameSurnameTotal > 0 && f.geoCode ? (
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => onShowSurname(f.surname, f.geoCode!)}
                >
                  List all {number.format(f.sameSurnameTotal)} in the family list
                </button>
              ) : null
            }
          />
        </div>
      )}
    </Dialog>
  )
}

function RelatedFamilies({
  title,
  families,
  villageOf,
  onOpen,
  empty,
  more,
}: {
  title: string
  families: Family[]
  villageOf: (f: Family) => string
  onOpen: (id: string) => void
  /** Shown when there are none; null hides the section */
  empty: string | null
  more?: ReactNode
}) {
  if (!families.length && empty === null) return null
  return (
    <section aria-label={title}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
        {more}
      </div>
      {families.length ? (
        <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border">
          {families.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                onClick={() => onOpen(x.id)}
                className="flex w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-muted/50"
              >
                <span className="min-w-0 flex-1 truncate font-medium">{x.head}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {villageOf(x)}
                </span>
                <span className="font-mono text-xs text-muted-foreground">{x.mobile ?? ''}</span>
                <span className="w-20 text-right text-xs tabular-nums">
                  {x.members === null ? '—' : `${number.format(x.members)} people`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{empty}</p>
      )}
    </section>
  )
}
