import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { Check, MapPinOff, MapPinned, Users } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import { constituency, constituencyLabel, townName } from '@/api/referenceApi'
import {
  useLinkPart,
  useVoterMap,
  type MapPlace,
  type RevenueCircle,
  type UnlinkedPart,
} from '@/api/voterRollApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { StatTile } from '@/components/ui/stat-tile'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { number } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** Where the map opens before it fits the constituency: its centre (database), else India */
const centre = (): L.LatLngTuple => {
  const c = constituency()?.centre
  return c ? [c.lat, c.lon] : [22.5, 79]
}

/** Colours of the Collector's map: red constituency line, thin dark village lines */
const LINE = { constituency: '#c81e1e', circle: '#52525b', village: '#27272a', selected: '#111827' }
/** Electors view: light to dark, by share of the largest village */
const ELECTOR_RAMP = ['#eef2ff', '#c7d2fe', '#818cf8', '#4f46e5', '#312e81']

const placed = (p: MapPlace) => Boolean(p.boundary) || (p.lat !== null && p.lon !== null)

const DEVANAGARI = '०१२३४५६७८९'
const digits = (n: number, mr: boolean) =>
  mr ? String(n).replace(/\d/g, (d) => DEVANAGARI[Number(d)]!) : String(n)

/** "9 to 12" / "९ ते १२", as printed on the Collector's map */
function partRange(p: Pick<MapPlace, 'partFrom' | 'partTo'>, mr: boolean) {
  if (p.partFrom === null) return ''
  if (p.partTo === null || p.partTo === p.partFrom) return digits(p.partFrom, mr)
  return `${digits(p.partFrom, mr)} ${mr ? 'ते' : 'to'} ${digits(p.partTo, mr)}`
}

type ColourBy = 'circle' | 'electors'

/**
 * Voter map: the office's assembly constituency drawn like the Collector's constituency map. Villages are filled by revenue circle (mahsul
 * mandal) and labelled with their polling station parts; the switch shades them by electors from the voter roll
 * instead. Outside the constituency is greyed out. Counts only, no names; the names are on the Voter roll page.
 */
export function VoterMapPage() {
  const { can } = usePermissions()
  const allowed = can('campaign.view')
  const { language } = useLanguage()
  const mr = language === 'mr'
  const query = useVoterMap(allowed)
  const places = useMemo(() => query.data?.items ?? [], [query.data])
  const circles = useMemo(() => query.data?.circles ?? [], [query.data])
  const nameOf = useCallback((p: MapPlace) => (mr && p.nameMr) || p.name, [mr])
  const [colourBy, setColourBy] = useState<ColourBy>('circle')
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [circleFilter, setCircleFilter] = useState('')
  const [showOutside, setShowOutside] = useState(false)
  const boundary = query.data?.constituency?.boundary ?? null
  const inAc = places.filter((p) => p.inside)
  const outside = places.filter((p) => !p.inside)
  const shown = useMemo(
    () => places.filter(placed).filter((p) => showOutside || p.inside),
    [places, showOutside],
  )
  const notPlaced = inAc.filter((p) => !placed(p))
  const chosen = places.find((p) => p.code === selected) ?? null
  const circleOf = useMemo(() => new Map(circles.map((c) => [c.code, c])), [circles])
  const loaded = (query.data?.electors ?? 0) > 0
  const listed = places
    .filter((p) => showOutside || p.inside)
    .filter((p) => !circleFilter || p.circle === circleFilter)
    .filter((p) => {
      const f = filter.trim().toLowerCase()
      return !f || p.name.toLowerCase().includes(f) || (p.nameMr ?? '').includes(f)
    })
    .sort((a, b) =>
      loaded
        ? b.electors - a.electors || a.name.localeCompare(b.name)
        : (a.partFrom ?? 9999) - (b.partFrom ?? 9999) || a.name.localeCompare(b.name),
    )

  if (!allowed)
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Your role does not allow seeing voter data. Ask the MLA or PA.
      </p>
    )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <MapPinned className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {mr ? `${constituencyLabel(true)} विधानसभा मतदारसंघ` : 'Voter map'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {constituencyLabel()}: villages by revenue circle with their polling stations, and
              electors from the voter roll. Click a village for details.
            </p>
          </div>
        </div>
        <fieldset
          aria-label="Colour villages by"
          className="m-0 inline-flex rounded-lg border bg-card p-0.5 text-sm shadow-card"
        >
          {(
            [
              ['circle', 'Revenue circle'],
              ['electors', 'Electors'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={colourBy === value}
              onClick={() => setColourBy(value)}
              className={cn(
                'rounded-md px-3 py-1.5',
                colourBy === value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted',
              )}
            >
              {label}
            </button>
          ))}
        </fieldset>
      </div>

      {query.isError ? (
        <p role="alert" className="text-sm text-critical">
          {query.error.message}
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Electors loaded"
              value={number.format(query.data?.electors ?? 0)}
              icon={Users}
            />
            <StatTile label="Villages in the constituency" value={number.format(inAc.length)} />
            <StatTile label="Revenue circles" value={number.format(circles.length)} />
            <StatTile
              label="Parts with no village"
              value={number.format(query.data?.unlinked.length ?? 0)}
              icon={MapPinned}
            />
          </div>

          {query.data && !loaded && (
            <p className="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
              No voter roll loaded yet, so villages show 0 electors. Load the parts from
              voters.eci.gov.in as shown on the{' '}
              <Link to="/voter-roll" className="font-medium underline">
                Voter roll
              </Link>{' '}
              page; each part then counts for its village by the polling station numbers on this
              map.
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <section className="flex flex-col gap-2 xl:col-span-9">
              <div className="relative overflow-hidden rounded-xl border bg-card shadow-card">
                <VoterLeafletMap
                  boundary={boundary}
                  places={shown}
                  circles={circleOf}
                  colourBy={colourBy}
                  selected={selected}
                  nameOf={nameOf}
                  mr={mr}
                  onSelect={setSelected}
                />
                <div className="pointer-events-none absolute top-3 left-14 z-[1000] max-w-[calc(100%-7rem)] rounded-lg border bg-card/95 px-3 py-2 shadow-card backdrop-blur">
                  <p className="text-sm leading-tight font-semibold">
                    {constituencyLabel(true)} विधानसभा मतदारसंघ
                  </p>
                  <p className="text-xs text-muted-foreground">
                    AC {constituencyLabel()}
                    {constituency()?.district ? ` · ${constituency()!.district} district` : ''}
                    {constituency()?.lokSabha ? ` · ${constituency()!.lokSabha} Lok Sabha` : ''}
                  </p>
                </div>
                <Legend
                  circles={circles}
                  places={inAc}
                  colourBy={colourBy}
                  mr={mr}
                  active={circleFilter}
                  onPick={(code) => setCircleFilter(code === circleFilter ? '' : code)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0.5 w-4"
                    style={{ background: LINE.constituency }}
                    aria-hidden
                  />
                  Constituency line
                </span>
                <span>
                  Numbers under each name are its polling stations (parts). Zoom in to see the
                  smaller villages&apos; names.
                </span>
                {outside.length > 0 && (
                  <label className="ml-auto inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={showOutside}
                      onChange={(e) => setShowOutside(e.target.checked)}
                      className="size-3.5 accent-primary"
                    />
                    Show {outside.length} tehsil villages outside AC {constituency()?.acNumber}
                  </label>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Villages, circles and polling station numbers from the constituency map of the
                District Election Officer; outlines from Census 2011 village boundaries (DataMeet,
                ODbL), as loaded for this office. Check part numbers copied from a map against the
                CEO polling station list.
              </p>
              {notPlaced.length > 0 && (
                <p className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                  <MapPinOff className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {notPlaced.map(nameOf).join(', ')}: hamlets with no outline of their own in the
                  census, so not drawn. They are in the list; add a point under{' '}
                  <Link to="/masters/geography" className="underline underline-offset-2">
                    Masters → Geography
                  </Link>
                  .
                </p>
              )}
            </section>

            <section className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-card xl:col-span-3">
              {chosen ? (
                <PlaceDetail
                  place={chosen}
                  circle={chosen.circle ? circleOf.get(chosen.circle) : undefined}
                  nameOf={nameOf}
                  mr={mr}
                  onClose={() => setSelected(null)}
                />
              ) : (
                <>
                  <header className="flex flex-col gap-2 border-b px-4 py-2.5">
                    <h2 className="text-sm font-semibold">
                      {loaded ? 'Villages by electors' : 'Villages by polling station'}
                    </h2>
                    <input
                      type="search"
                      aria-label="Find a village"
                      placeholder="Find a village"
                      className={`${inputClass} h-8 w-full`}
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  </header>
                  {query.isPending ? (
                    <Loader />
                  ) : (
                    <ul className="max-h-[34rem] divide-y overflow-y-auto">
                      {listed.map((p) => (
                        <li key={p.code}>
                          <button
                            type="button"
                            onClick={() => setSelected(p.code)}
                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset"
                          >
                            <span
                              className="size-3 shrink-0 rounded-sm border border-black/20"
                              style={{
                                background: p.circle
                                  ? circleOf.get(p.circle)?.colour
                                  : 'transparent',
                              }}
                              aria-hidden
                            />
                            <span className="min-w-0 flex-1 truncate">{nameOf(p)}</span>
                            {!placed(p) && (
                              <span className="text-[10px] text-muted-foreground">not drawn</span>
                            )}
                            <span className="text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                              {loaded ? (
                                <>
                                  <span className="font-semibold text-foreground">
                                    {number.format(p.electors)}
                                  </span>{' '}
                                  electors
                                </>
                              ) : (
                                partRange(p, mr)
                              )}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </section>
          </div>

          {query.data && query.data.unlinked.length > 0 && (
            <UnlinkedParts parts={query.data.unlinked} places={inAc} nameOf={nameOf} />
          )}
        </>
      )}
    </div>
  )
}

/** The colour key, over the map's corner like the Collector's map; click a circle to list only its villages. */
function Legend({
  circles,
  places,
  colourBy,
  mr,
  active,
  onPick,
}: {
  circles: RevenueCircle[]
  places: MapPlace[]
  colourBy: ColourBy
  mr: boolean
  active: string
  onPick: (code: string) => void
}) {
  if (colourBy === 'electors')
    return (
      <div className="absolute right-3 bottom-6 z-[1000] rounded-lg border bg-card/95 p-2.5 text-xs shadow-card">
        <p className="mb-1.5 font-medium">Electors per village</p>
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">fewer</span>
          {ELECTOR_RAMP.map((c) => (
            <span key={c} className="h-3 w-5 border border-black/10" style={{ background: c }} />
          ))}
          <span className="text-muted-foreground">more</span>
        </div>
      </div>
    )
  return (
    <div className="absolute right-3 bottom-6 z-[1000] w-56 rounded-lg border bg-card/95 text-xs shadow-card backdrop-blur">
      <p className="border-b px-2.5 py-1.5 font-semibold">{mr ? 'महसूल मंडळ' : 'Revenue circle'}</p>
      <ul className="py-1">
        {circles.map((c) => {
          const count = places.filter((p) => p.circle === c.code).length
          return (
            <li key={c.code}>
              <button
                type="button"
                onClick={() => onPick(c.code)}
                aria-pressed={active === c.code}
                className={cn(
                  'flex w-full items-center gap-2 px-2.5 py-1 text-left hover:bg-muted',
                  active === c.code && 'bg-muted font-semibold',
                )}
              >
                <span
                  className="h-3 w-5 shrink-0 border border-black/25"
                  style={{ background: c.colour }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">{(mr && c.nameMr) || c.name}</span>
                <span className="text-muted-foreground tabular-nums">{count}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <ul className="flex flex-col gap-1 border-t px-2.5 py-2 text-muted-foreground">
        <li className="flex items-center gap-2">
          <span
            className="h-0.5 w-5 shrink-0"
            style={{ background: LINE.constituency }}
            aria-hidden
          />
          {mr ? 'मतदारसंघ सीमा' : 'Constituency boundary'}
        </li>
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 shrink-0" style={{ background: LINE.circle }} aria-hidden />
          {mr ? 'मंडळ सीमा' : 'Circle boundary'}
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-5 shrink-0 border border-zinc-300 bg-white" aria-hidden />
          {mr ? 'गाव सीमा' : 'Village boundary'}
        </li>
      </ul>
    </div>
  )
}

function PlaceDetail({
  place,
  circle,
  nameOf,
  mr,
  onClose,
}: {
  place: MapPlace
  circle: RevenueCircle | undefined
  nameOf: (p: MapPlace) => string
  mr: boolean
  onClose: () => void
}) {
  const share = (n: number) =>
    place.electors ? `${((100 * n) / place.electors).toFixed(1)}%` : '—'
  return (
    <>
      <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <h2 className="text-sm font-semibold">{nameOf(place)}</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          All villages
        </Button>
      </header>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 p-4 text-sm">
        <dt className="text-muted-foreground">Revenue circle</dt>
        <dd className="flex items-center gap-1.5">
          {circle ? (
            <>
              <span
                className="h-3 w-4 shrink-0 border border-black/25"
                style={{ background: circle.colour }}
                aria-hidden
              />
              {(mr && circle.nameMr) || circle.name}
            </>
          ) : (
            `Not in AC ${constituency()?.acNumber ?? ''}`
          )}
        </dd>
        <dt className="text-muted-foreground">Polling stations</dt>
        <dd className="tabular-nums">{partRange(place, mr) || '—'}</dd>
        {place.sharedWith.length > 0 && (
          <>
            <dt className="text-muted-foreground">Shared with</dt>
            <dd>{place.sharedWith.join(', ')}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Electors</dt>
        <dd className="font-semibold tabular-nums">{number.format(place.electors)}</dd>
        <dt className="text-muted-foreground">Men</dt>
        <dd className="tabular-nums">
          {number.format(place.male)}{' '}
          <span className="text-xs text-muted-foreground">{share(place.male)}</span>
        </dd>
        <dt className="text-muted-foreground">Women</dt>
        <dd className="tabular-nums">
          {number.format(place.female)}{' '}
          <span className="text-xs text-muted-foreground">{share(place.female)}</span>
        </dd>
        <dt className="text-muted-foreground">Third gender</dt>
        <dd className="tabular-nums">{number.format(place.third)}</dd>
      </dl>
      {place.sharedWith.length > 0 && (
        <p className="px-4 pb-3 text-xs text-muted-foreground">
          These polling stations serve several villages, so their electors count for each of them.
        </p>
      )}
      <div className="border-t p-4 text-sm">
        <p className="mb-2 text-xs font-medium text-muted-foreground">Voter roll parts loaded</p>
        {place.partNumbers.length ? (
          <ul className="flex flex-wrap gap-2">
            {place.partNumbers.map((n) => (
              <li key={n}>
                <Link
                  to={`/voter-roll?part=${n}`}
                  className="inline-block rounded-md border px-2 py-1 text-xs hover:bg-muted"
                >
                  Part {n}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">None of its parts is loaded yet.</p>
        )}
      </div>
    </>
  )
}

/** Parts of the roll outside every village's polling station range, with a village guessed from their sections. */
function UnlinkedParts({
  parts,
  places,
  nameOf,
}: {
  parts: UnlinkedPart[]
  places: MapPlace[]
  nameOf: (p: MapPlace) => string
}) {
  const link = useLinkPart()
  const [choice, setChoice] = useState<Record<number, string>>({})
  const valueOf = (u: UnlinkedPart) => choice[u.part] ?? u.guess ?? ''
  const options = useMemo(
    () => [...places].sort((a, b) => nameOf(a).localeCompare(nameOf(b))),
    [places, nameOf],
  )
  const guessed = parts.filter((u) => valueOf(u))

  const save = async (list: UnlinkedPart[]) => {
    try {
      for (const u of list) await link.mutateAsync({ part: u.part, geoCode: valueOf(u) })
      toast.success(
        list.length === 1 ? `Part ${list[0]!.part} linked` : `${list.length} parts linked`,
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not link')
    }
  }

  return (
    <Panel
      title="Parts with no village"
      action={
        guessed.length > 0 && (
          <Button size="sm" disabled={link.isPending} onClick={() => void save(guessed)}>
            <Check className="size-4" aria-hidden /> Link {guessed.length} with a village chosen
          </Button>
        )
      }
    >
      <p className="px-4 pt-3 text-xs text-muted-foreground">
        These parts are outside every village&apos;s polling station numbers on the map. The village
        is guessed from the section names printed in each part. Check it before linking.
      </p>
      <div className="max-h-96 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="px-4 py-2 font-medium">Part</th>
              <th className="px-4 py-2 text-right font-medium">Electors</th>
              <th className="px-4 py-2 font-medium">Sections in the part</th>
              <th className="px-4 py-2 font-medium">Village</th>
              <th className="px-4 py-2">
                <span className="sr-only">Link</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {parts.map((u) => (
              <tr key={u.part} className="align-top">
                <td className="px-4 py-2">
                  <Link to={`/voter-roll?part=${u.part}`} className="font-medium underline">
                    {u.part}
                  </Link>
                </td>
                <td className="px-4 py-2 text-right tabular-nums">{number.format(u.electors)}</td>
                <td className="max-w-md px-4 py-2 text-xs text-muted-foreground">
                  {u.sections.join(' · ') || '—'}
                </td>
                <td className="px-4 py-2">
                  <select
                    aria-label={`Village for part ${u.part}`}
                    className={`${inputClass} w-52`}
                    value={valueOf(u)}
                    onChange={(e) => setChoice({ ...choice, [u.part]: e.target.value })}
                  >
                    <option value="">Choose a village</option>
                    {options.map((p) => (
                      <option key={p.code} value={p.code}>
                        {nameOf(p)}
                        {p.code === u.guess ? ' (guess)' : ''}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!valueOf(u) || link.isPending}
                    onClick={() => void save([u])}
                  >
                    Link
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

type Ring = number[][]

/** Distance (in degrees, longitude scaled by latitude) from a point to the nearest edge of the rings */
function edgeDistance(x: number, y: number, rings: Ring[], kx: number) {
  let best = Infinity
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i]!
      const [bx, by] = ring[j]!
      const dx = (bx! - ax!) * kx
      const dy = by! - ay!
      const px = (x - ax!) * kx
      const py = y - ay!
      const t = dx || dy ? Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy))) : 0
      best = Math.min(best, Math.hypot(px - t * dx, py - t * dy))
    }
  }
  return best
}

function insideRings(x: number, y: number, rings: Ring[]) {
  let hit = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i]!
      const [bx, by] = ring[j]!
      if (ay! > y !== by! > y && x < ((bx! - ax!) * (y - ay!)) / (by! - ay!) + ax!) hit = !hit
    }
  }
  return hit
}

/**
 * Where a village's label goes: the point deepest inside its largest piece (pole of inaccessibility, by a grid
 * search refined twice). Unlike the centroid it is always inside, even for long or bent villages.
 */
function labelPoint(geojson: string): L.LatLngTuple | null {
  const geom = JSON.parse(geojson) as GeoJSON.Polygon | GeoJSON.MultiPolygon
  const polygons = (geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates) as Ring[][]
  const size = (rings: Ring[]) => {
    const xs = rings[0]!.map((c) => c[0]!)
    const ys = rings[0]!.map((c) => c[1]!)
    return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
  }
  const rings = [...polygons].sort((a, b) => size(b) - size(a))[0]
  if (!rings?.[0]?.length) return null
  const xs = rings[0].map((c) => c[0]!)
  const ys = rings[0].map((c) => c[1]!)
  let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const kx = Math.cos((((y0 + y1) / 2) * Math.PI) / 180)
  let best: [number, number, number] = [(x0 + x1) / 2, (y0 + y1) / 2, -1]
  for (let round = 0; round < 3; round++) {
    const steps = 14
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= steps; j++) {
        const x = x0 + ((x1 - x0) * i) / steps
        const y = y0 + ((y1 - y0) * j) / steps
        if (!insideRings(x, y, rings)) continue
        const d = edgeDistance(x, y, rings, kx)
        if (d > best[2]) best = [x, y, d]
      }
    }
    // Narrow the search window around the best point so far
    const wx = (x1 - x0) / 5
    const wy = (y1 - y0) / 5
    ;[x0, x1, y0, y1] = [best[0] - wx, best[0] + wx, best[1] - wy, best[1] + wy]
  }
  return best[2] < 0 ? null : [best[1], best[0]]
}

/** Space kept free on the map's right for the legend, so it never covers a village */
const LEGEND_SPACE = 236

interface Placed {
  code: string
  /** A revenue circle's name (a heading at the overview) or a village's name and polling stations */
  kind: 'circle' | 'village'
  marker: L.Marker
  /** The village's shape, to measure how much room the label has */
  shape: L.Path | null
  /** Labels are placed in this order: the town, the circles, then the largest villages */
  priority: number
}

/** Circle names show at the overview and give way to village names from this many zoom steps in */
const CIRCLE_NAMES_UNTIL = 1

/**
 * Label placement for the current zoom: in priority order, a label shows only when it neither overlaps one
 * already placed nor is much wider than its own village. Zooming in reveals the smaller villages' names.
 */
function layoutLabels(m: L.Map, labels: Placed[], selected: string | null, overview: number) {
  const taken: DOMRect[] = []
  const circlesShown = m.getZoom() < overview + CIRCLE_NAMES_UNTIL
  const ordered = [...labels].sort(
    (a, b) => Number(b.code === selected) - Number(a.code === selected) || b.priority - a.priority,
  )
  for (const l of ordered) {
    const el = l.marker.getElement()
    if (!el) continue
    el.style.visibility = 'hidden'
    if (l.kind === 'circle' && !circlesShown) continue
    const box = el.firstElementChild?.getBoundingClientRect()
    if (!box?.width) continue
    let roomy = true
    if (l.code !== selected && l.priority !== Infinity && l.shape && 'getBounds' in l.shape) {
      const b = (l.shape as unknown as L.Polygon).getBounds()
      const width =
        m.latLngToContainerPoint(b.getNorthEast()).x - m.latLngToContainerPoint(b.getSouthWest()).x
      roomy = box.width <= width * 2
    }
    const pad = 3
    const clash = taken.some(
      (t) =>
        box.left - pad < t.right &&
        box.right + pad > t.left &&
        box.top - pad < t.bottom &&
        box.bottom + pad > t.top,
    )
    if (roomy && !clash) {
      el.style.visibility = 'visible'
      taken.push(box)
    }
  }
}

function VoterLeafletMap({
  boundary,
  places,
  circles,
  colourBy,
  selected,
  nameOf,
  mr,
  onSelect,
}: {
  boundary: string | null
  places: MapPlace[]
  circles: Map<string, RevenueCircle>
  colourBy: ColourBy
  selected: string | null
  nameOf: (p: MapPlace) => string
  mr: boolean
  onSelect: (code: string) => void
}) {
  const element = useRef<HTMLElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const area = useRef<L.LayerGroup | null>(null)
  const fitView = useRef<{ box: L.LatLngBounds; options: L.FitBoundsOptions } | null>(null)
  const villageLabels = useRef<Placed[]>([])
  const circleLabels = useRef<Placed[]>([])
  const circleLayer = useRef<L.LayerGroup | null>(null)
  /** The zoom that shows the whole constituency */
  const overview = useRef(10)
  const selectedRef = useRef(selected)
  useEffect(() => {
    selectedRef.current = selected
  }, [selected])
  // Label points are worked out once per village, not on every redraw
  const anchors = useMemo(() => {
    const out = new Map<string, L.LatLngTuple>()
    for (const p of places) {
      const at = p.boundary ? labelPoint(p.boundary) : null
      if (at) out.set(p.code, at)
      else if (p.lat !== null && p.lon !== null) out.set(p.code, [p.lat, p.lon])
    }
    return out
  }, [places])

  useEffect(() => {
    if (!element.current || map.current) return
    const m = L.map(element.current, {
      scrollWheelZoom: false,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
    }).setView(centre(), constituency()?.centre ? 10 : 5)
    // OpenStreetMap greyed and faded (voter-map-tiles in index.css): context around the constituency
    // without competing with the circle colours
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      className: 'voter-map-tiles',
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors; villages: Census 2011 via DataMeet (ODbL)',
    }).addTo(m)
    // Drawing order: villages, then circle lines, then the constituency line, then labels; a village raised on
    // hover stays under the lines
    m.createPane('circleLines').style.zIndex = '450'
    m.createPane('acLine').style.zIndex = '460'
    for (const name of ['circleLines', 'acLine']) m.getPane(name)!.style.pointerEvents = 'none'
    area.current = L.layerGroup().addTo(m)
    layer.current = L.layerGroup().addTo(m)
    circleLayer.current = L.layerGroup().addTo(m)
    L.control.scale({ imperial: false, position: 'bottomleft', maxWidth: 140 }).addTo(m)
    const home = new L.Control({ position: 'topleft' })
    home.onAdd = () => {
      const bar = L.DomUtil.create('div', 'leaflet-bar')
      const button = L.DomUtil.create('a', 'voter-map-home', bar)
      button.href = '#'
      button.title = 'Show the whole constituency'
      button.setAttribute('role', 'button')
      button.setAttribute('aria-label', 'Show the whole constituency')
      button.innerHTML =
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"/></svg>'
      L.DomEvent.on(button, 'click', (e) => {
        L.DomEvent.preventDefault(e)
        if (fitView.current) m.fitBounds(fitView.current.box, fitView.current.options)
      })
      L.DomEvent.disableClickPropagation(bar)
      return bar
    }
    home.addTo(m)
    const north = new L.Control({ position: 'topright' })
    north.onAdd = () => {
      const div = L.DomUtil.create('div', 'voter-map-north')
      div.setAttribute('aria-label', 'North is up')
      div.innerHTML =
        '<svg viewBox="0 0 24 32" width="22" height="30" aria-hidden="true"><path d="M12 2 20 26 12 21 4 26Z" fill="#27272a"/><path d="M12 2 12 21 4 26Z" fill="#a1a1aa"/></svg><span>N</span>'
      return div
    }
    north.addTo(m)
    m.on('zoomend moveend resize', () =>
      layoutLabels(
        m,
        [...villageLabels.current, ...circleLabels.current],
        selectedRef.current,
        overview.current,
      ),
    )
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  // The constituency alone: everything outside its line hidden under a solid fill the colour of the map
  // background, so only the constituency shows and the view is held to it
  useEffect(() => {
    const m = map.current
    if (!m || !area.current || !boundary) return
    area.current.clearLayers()
    const geom = JSON.parse(boundary) as GeoJSON.Polygon | GeoJSON.MultiPolygon
    const outers =
      geom.type === 'Polygon' ? [geom.coordinates[0]!] : geom.coordinates.map((p) => p[0]!)
    const world: L.LatLngTuple[] = [
      [-89, -179],
      [-89, 179],
      [89, 179],
      [89, -179],
    ]
    L.polygon([world, ...outers.map((r) => r.map(([lon, lat]) => [lat, lon] as L.LatLngTuple))], {
      stroke: false,
      fillColor: '#f4f4f5',
      fillOpacity: 1,
      interactive: false,
    }).addTo(area.current)
    // A white casing under the red line keeps it crisp over any fill
    L.geoJSON(geom, {
      pane: 'acLine',
      style: () => ({ color: '#ffffff', weight: 6, opacity: 0.9, fill: false }),
      interactive: false,
    }).addTo(area.current)
    const line = L.geoJSON(geom, {
      pane: 'acLine',
      style: () => ({ color: LINE.constituency, weight: 2.5, fill: false, lineJoin: 'round' }),
      interactive: false,
    }).addTo(area.current)
    const box = line.getBounds()
    const narrow = (element.current?.clientWidth ?? 0) < 720
    const options: L.FitBoundsOptions = {
      paddingTopLeft: [narrow ? 16 : 56, narrow ? 72 : 76],
      paddingBottomRight: [narrow ? 16 : LEGEND_SPACE, 28],
    }
    m.fitBounds(box, options)
    fitView.current = { box, options }
    overview.current = m.getZoom()
    m.setMaxBounds(box.pad(0.3))
    m.setMinZoom(m.getZoom() - 1)
  }, [boundary])

  // Revenue circle outlines (the darker lines between circles) and their names as headings
  useEffect(() => {
    const m = map.current
    const group = circleLayer.current
    if (!group || !m) return
    group.clearLayers()
    const placedCircles: Placed[] = []
    for (const c of circles.values()) {
      if (!c.boundary) continue
      L.geoJSON(JSON.parse(c.boundary) as GeoJSON.GeoJsonObject, {
        pane: 'circleLines',
        style: () => ({
          color: LINE.circle,
          weight: 1.6,
          opacity: 0.85,
          fill: false,
          lineJoin: 'round',
        }),
        interactive: false,
      }).addTo(group)
      const at = c.code === 'MUNICIPAL' ? null : labelPoint(c.boundary)
      if (!at) continue
      const marker = L.marker(at, {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: 'voter-map-label circle',
          html: `<span><span class="name"${mr ? ' lang="mr"' : ''}>${(mr && c.nameMr) || c.name}</span></span>`,
          iconSize: [0, 0],
        }),
      }).addTo(group)
      placedCircles.push({
        code: c.code,
        kind: 'circle',
        marker,
        shape: null,
        priority: Number.MAX_VALUE,
      })
    }
    circleLabels.current = placedCircles
    layoutLabels(
      m,
      [...villageLabels.current, ...placedCircles],
      selectedRef.current,
      overview.current,
    )
  }, [circles, mr])

  useEffect(() => {
    const m = map.current
    const group = layer.current
    if (!group || !m) return
    group.clearLayers()
    const most = Math.max(1, ...places.map((p) => p.electors))
    const fillOf = (p: MapPlace) => {
      if (!p.inside) return '#d4d4d8'
      if (colourBy === 'circle') return (p.circle && circles.get(p.circle)?.colour) || '#d4d4d8'
      if (!p.electors) return '#f4f4f5'
      const step = Math.min(
        ELECTOR_RAMP.length - 1,
        Math.floor((p.electors / most) * ELECTOR_RAMP.length),
      )
      return ELECTOR_RAMP[step]!
    }
    const placedLabels: Placed[] = []
    for (const p of places) {
      const isSelected = p.code === selected
      const base: L.PathOptions = {
        color: isSelected ? LINE.selected : '#ffffff',
        weight: isSelected ? 2.5 : 1,
        opacity: 1,
        fillColor: fillOf(p),
        fillOpacity: p.inside ? 0.96 : 0.45,
      }
      const parts = partRange(p, mr)
      const circle = p.circle ? circles.get(p.circle) : undefined
      const tip =
        `<div class="voter-map-tip"><strong>${nameOf(p)}</strong>` +
        (circle ? `<span>${(mr && circle.nameMr) || circle.name}</span>` : '') +
        (parts ? `<span>${mr ? 'मतदान केंद्र' : 'Polling stations'} ${parts}</span>` : '') +
        `<span>${number.format(p.electors)} electors</span></div>`
      const shape: L.Path = p.boundary
        ? (L.geoJSON(JSON.parse(p.boundary) as GeoJSON.GeoJsonObject, {
            style: () => base,
          }) as unknown as L.Path)
        : L.circleMarker([p.lat!, p.lon!], { ...base, radius: 6, weight: 1.5 })
      shape
        .bindTooltip(tip, { sticky: true, direction: 'top', offset: [0, -8], opacity: 1 })
        .on('click', () => onSelect(p.code))
        .on('mouseover', () => {
          if (!isSelected) shape.setStyle({ color: LINE.village, weight: 2 })
          shape.bringToFront()
        })
        .on('mouseout', () => {
          if (!isSelected) shape.setStyle({ color: '#ffffff', weight: 1 })
        })
        .addTo(group)
      if (isSelected) shape.bringToFront()

      const at = anchors.get(p.code)
      if (p.inside && at) {
        const marker = L.marker(at, {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: 'voter-map-label',
            html:
              `<span><span class="name">${p.level === 'ulb' ? townName(nameOf(p)) : nameOf(p)}</span>` +
              (parts ? `<span class="parts">${parts}</span>` : '') +
              '</span>',
            iconSize: [0, 0],
          }),
        }).addTo(group)
        const bounds = p.boundary ? (shape as unknown as L.Polygon).getBounds() : null
        placedLabels.push({
          code: p.code,
          kind: 'village',
          marker,
          shape,
          // The town first, then by area on the map
          priority:
            p.level === 'ulb'
              ? Infinity
              : bounds
                ? (bounds.getEast() - bounds.getWest()) * (bounds.getNorth() - bounds.getSouth())
                : 0,
        })
      }
    }
    villageLabels.current = placedLabels
    layoutLabels(m, [...placedLabels, ...circleLabels.current], selected, overview.current)
  }, [places, anchors, circles, colourBy, selected, nameOf, mr, onSelect])

  return (
    <section
      ref={element}
      aria-label="Map of the constituency's villages coloured by revenue circle or electors. The list beside it has the same villages."
      className="voter-map h-[32rem] w-full bg-[#f4f4f5] sm:h-[min(80vh,54rem)] sm:min-h-[38rem]"
    />
  )
}
