import { ChevronLeft, ChevronRight, ExternalLink, FileScan, Users } from 'lucide-react'
import { useId } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePermissions } from '@/api/authApi'
import { useElectors, useRollSummary, type RollSummary } from '@/api/voterRollApi'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { StatTile } from '@/components/ui/stat-tile'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDate, number } from '@/lib/format'

const PAGE_SIZE = 50
const ECI_DOWNLOAD = 'https://voters.eci.gov.in/download-eroll?stateCode=S13'
const RELATION: Record<string, string> = {
  FATHER: 'F/o',
  HUSBAND: 'H/o',
  MOTHER: 'M/o',
  OTHER: 'Rel.',
}

const share = (part: number | null | undefined, whole: number) =>
  whole ? `${((100 * (part ?? 0)) / whole).toFixed(1)}%` : '—'

/** Shown until the first part is saved: where the roll comes from and how it gets here. */
function HowToLoad({ acNumber }: { acNumber?: number }) {
  return (
    <Panel title="No voter roll loaded yet">
      <ol className="flex list-decimal flex-col gap-2 py-4 pr-4 pl-10 text-sm">
        <li>
          On{' '}
          <a
            href={ECI_DOWNLOAD}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium underline"
          >
            voters.eci.gov.in → Download Electoral Roll{' '}
            <ExternalLink className="size-3" aria-hidden />
          </a>
          , choose Maharashtra → Ahmednagar → {acNumber ?? 217} – Sangamner, language Marathi, and
          download each part PDF (one CAPTCHA per part).
        </li>
        <li>
          Open the{' '}
          <Link to="/documents" className="font-medium underline">
            Document reader
          </Link>
          , upload a part as <em>Voter roll</em>, read it and fix anything it flags.
        </li>
        <li>Save it. The part then shows here with its electors.</li>
      </ol>
    </Panel>
  )
}

function Summary({ data }: { data: RollSummary }) {
  const maxBand = Math.max(1, ...data.ageBands.map((b) => b.count))
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Electors" value={number.format(data.electors)} icon={Users} />
        <StatTile label="Parts loaded" value={number.format(data.partCount)} icon={FileScan} />
        <StatTile
          label="Women"
          value={share(data.female, data.electors)}
          unit={`${number.format(data.female ?? 0)}`}
        />
        <StatTile
          label="Without EPIC number"
          value={number.format(data.noEpic ?? 0)}
          unit={data.lastLoaded ? `last saved ${formatDate(data.lastLoaded)}` : undefined}
        />
      </div>
      <Panel title="Electors by age">
        <ul className="flex flex-col gap-2 p-4 text-sm">
          {data.ageBands.map((b) => (
            <li key={b.band} className="grid grid-cols-[4rem_1fr_6rem] items-center gap-3">
              <span className="text-muted-foreground">{b.band}</span>
              <span className="h-3 rounded bg-muted">
                <span
                  className="block h-3 rounded bg-primary"
                  style={{ width: `${(100 * b.count) / maxBand}%` }}
                />
              </span>
              <span className="text-right tabular-nums">
                {number.format(b.count)}{' '}
                <span className="text-xs text-muted-foreground">
                  {share(b.count, data.electors)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}

/**
 * Voter roll: the constituency's electoral roll as saved by the Document reader, part by part. Campaign data,
 * only for roles with campaign.view; each page of names is written to the audit log.
 */
export function VoterRollPage() {
  const { can } = usePermissions()
  const allowed = can('campaign.view')
  const ids = { search: useId(), part: useId(), gender: useId() }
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
  const summary = useRollSummary()
  const loaded = (summary.data?.electors ?? 0) > 0
  const list = useElectors(
    {
      page,
      pageSize: PAGE_SIZE,
      part: get('part') ? Number(get('part')) : undefined,
      search: get('search') || undefined,
      gender: get('gender') || undefined,
    },
    allowed && loaded,
  )
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  if (!allowed)
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Your role does not allow seeing the voter roll. Ask the MLA or PA.
      </p>
    )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <Users className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Voter roll</h1>
          <p className="text-sm text-muted-foreground">
            Electoral roll of {summary.data?.acNumber ?? 217} – Sangamner from voters.eci.gov.in,
            read and checked in the Document reader. Campaign data: kept apart from complaints.
          </p>
        </div>
      </div>

      {summary.isError ? (
        <p className="py-8 text-center text-sm">Could not load the roll. {summary.error.message}</p>
      ) : summary.isPending ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
      ) : !loaded ? (
        <HowToLoad acNumber={summary.data.acNumber} />
      ) : (
        <>
          <Summary data={summary.data} />

          <Panel title="Parts">
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
                  <tr className="border-b text-left">
                    <th className="px-4 py-2 font-medium">Part</th>
                    <th className="px-4 py-2 font-medium">First section</th>
                    <th className="px-4 py-2 text-right font-medium">Electors</th>
                    <th className="px-4 py-2 text-right font-medium">Men</th>
                    <th className="px-4 py-2 text-right font-medium">Women</th>
                    <th className="px-4 py-2 text-right font-medium">Third gender</th>
                    <th className="px-4 py-2 text-right font-medium">Average age</th>
                    <th className="px-4 py-2 font-medium">Saved</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {summary.data.parts.map((p) => (
                    <tr key={p.part} className="hover:bg-muted/50">
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          className="font-medium underline"
                          onClick={() => set({ part: String(p.part) })}
                        >
                          {p.part}
                        </button>
                      </td>
                      <td className="px-4 py-2">
                        {p.firstSection ?? '—'}
                        {p.sections > 1 && (
                          <span className="text-xs text-muted-foreground">
                            {' '}
                            +{p.sections - 1} more
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {number.format(p.electors)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{number.format(p.male)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {number.format(p.female)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {number.format(p.third)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{p.avgAge ?? '—'}</td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        <Link to={`/documents/${p.batchId}`} className="underline">
                          {formatDate(p.loadedAt)}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              // Search on Enter, not per key: each page of names is a line in the audit log
              e.preventDefault()
              const value = new FormData(e.currentTarget).get('search')
              set({ search: String(value ?? '').trim() || null })
            }}
          >
            <label
              htmlFor={ids.search}
              className="flex flex-col gap-1 text-xs text-muted-foreground"
            >
              Search
              <input
                id={ids.search}
                type="search"
                name="search"
                placeholder="Name, relative, EPIC or house no."
                className={`${inputClass} w-64`}
                defaultValue={get('search')}
              />
            </label>
            <label htmlFor={ids.part} className="flex flex-col gap-1 text-xs text-muted-foreground">
              Part
              <select
                id={ids.part}
                className={`${inputClass} w-32`}
                value={get('part')}
                onChange={(e) => set({ part: e.target.value || null })}
              >
                <option value="">Every part</option>
                {summary.data.parts.map((p) => (
                  <option key={p.part} value={p.part}>
                    {p.part}
                  </option>
                ))}
              </select>
            </label>
            <label
              htmlFor={ids.gender}
              className="flex flex-col gap-1 text-xs text-muted-foreground"
            >
              Gender
              <select
                id={ids.gender}
                className={`${inputClass} w-36`}
                value={get('gender')}
                onChange={(e) => set({ gender: e.target.value || null })}
              >
                <option value="">Everyone</option>
                <option value="M">Men</option>
                <option value="F">Women</option>
                <option value="T">Third gender</option>
              </select>
            </label>
            <Button type="submit" variant="outline">
              Search
            </Button>
            <span className="ml-auto text-sm text-muted-foreground">
              {list.data ? `${number.format(total)} electors` : ''}
            </span>
          </form>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr className="border-b text-left">
                  <th className="px-4 py-2.5 font-medium">Part / Sr.</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Relative</th>
                  <th className="px-4 py-2.5 font-medium">House</th>
                  <th className="px-4 py-2.5 font-medium">Age</th>
                  <th className="px-4 py-2.5 font-medium">Gender</th>
                  <th className="px-4 py-2.5 font-medium">EPIC</th>
                  <th className="px-4 py-2.5 font-medium">Section</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.isError ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      Could not load electors. {list.error.message}
                    </td>
                  </tr>
                ) : list.data?.items.length ? (
                  list.data.items.map((e) => (
                    <tr key={`${e.part}-${e.serial}`} className="hover:bg-muted/50">
                      <td className="px-4 py-2 whitespace-nowrap tabular-nums">
                        {e.part} / {e.serial}
                      </td>
                      <td className="px-4 py-2 font-medium">{e.name}</td>
                      <td className="px-4 py-2">
                        {e.relativeName && (
                          <>
                            <span className="text-xs text-muted-foreground">
                              {RELATION[e.relation ?? 'OTHER']}{' '}
                            </span>
                            {e.relativeName}
                          </>
                        )}
                      </td>
                      <td className="px-4 py-2">{e.house ?? '—'}</td>
                      <td className="px-4 py-2 tabular-nums">{e.age ?? '—'}</td>
                      <td className="px-4 py-2">{e.gender ?? '—'}</td>
                      <td className="px-4 py-2 font-mono text-xs">{e.epic ?? '—'}</td>
                      <td className="px-4 py-2 text-xs text-muted-foreground">{e.section ?? ''}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                      {list.isPending ? 'Loading…' : 'No electors match.'}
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
                Page {page + 1} of {pages}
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
        </>
      )}
    </div>
  )
}
