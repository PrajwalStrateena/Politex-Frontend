import 'leaflet/dist/leaflet.css'
import { useQuery } from '@tanstack/react-query'
import L from 'leaflet'
import { Map as MapIcon, MapPinOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { dashboardKeys, dashboardService, type MapWard } from '@/api/dashboardApi'
import { DateRangeFilter } from '@/features/dashboard'
import { useDateRange } from '@/features/dashboard/hooks/use-date-range'
import { LIVE } from '@/features/dashboard/hooks/live'
import { number } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { constituency } from '@/api/referenceApi'

/** Where the map opens before it fits the placed wards: the constituency's centre (database), else India */
const centre = (): L.LatLngTuple => {
  const c = constituency()?.centre
  return c ? [c.lat, c.lon] : [22.5, 79]
}

/** Colour band by open complaints: none, a few, many */
function band(open: number): 'none' | 'some' | 'many' {
  return open === 0 ? 'none' : open < 5 ? 'some' : 'many'
}

const BAND_LABEL = { none: 'No open complaints', some: '1 to 4 open', many: '5 or more open' }
const BAND_DOT = { none: 'bg-muted-foreground/50', some: 'bg-warning', many: 'bg-critical' }

/** Theme colours for Leaflet, which draws with plain colour strings */
function colours() {
  const css = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return {
    none: read('--color-muted-foreground', '#71717a'),
    some: read('--color-warning', '#fab219'),
    many: read('--color-critical', '#d03b3b'),
  }
}

/**
 * Wards coloured by open complaints. A ward shows as its boundary when loaded (tracker G01), else as a point
 * from Masters > Geography; wards with neither are listed beside the map so none is hidden. Click a ward to
 * open its summary.
 */
export function WardMapPage() {
  const { language } = useLanguage()
  const { range } = useDateRange()
  const query = useQuery({
    queryKey: dashboardKeys.map(range),
    queryFn: () => dashboardService.map(range),
    ...LIVE,
  })
  const wards = useMemo(() => query.data?.items ?? [], [query.data])
  // Stable between renders, so the map redraws (and refits) only when the data changes
  const placed = useMemo(
    () => wards.filter((w) => w.boundary || (w.lat !== null && w.lon !== null)),
    [wards],
  )
  const unplaced = wards.filter((w) => !placed.includes(w))
  const nameOf = useCallback((w: MapWard) => (language === 'mr' && w.nameMr) || w.name, [language])
  const [showAll, setShowAll] = useState(false)
  const ranked = [...wards].sort(
    (a, b) => b.openComplaints - a.openComplaints || b.overdueComplaints - a.overdueComplaints,
  )
  const listed = showAll ? ranked : ranked.filter((w) => w.openComplaints > 0 || w.received > 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <MapIcon className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ward map</h1>
            <p className="text-sm text-muted-foreground">
              Wards coloured by open complaints. Click a ward for its summary and complaints.
            </p>
          </div>
        </div>
        <DateRangeFilter />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="flex flex-col gap-2 xl:col-span-8">
          <div className="overflow-hidden rounded-xl border bg-card shadow-card">
            {query.isError ? (
              <p role="alert" className="p-4 text-sm text-critical">
                {query.error.message}
              </p>
            ) : (
              <WardLeafletMap wards={placed} nameOf={nameOf} />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
            {(['none', 'some', 'many'] as const).map((b) => (
              <span key={b} className="inline-flex items-center gap-1.5">
                <span className={cn('size-2.5 rounded-full', BAND_DOT[b])} aria-hidden />
                {BAND_LABEL[b]}
              </span>
            ))}
            {query.data && (
              <span className="ml-auto">
                {number.format(placed.length)} of {number.format(wards.length)} wards on the map
              </span>
            )}
          </div>
          {unplaced.length > 0 && (
            <p className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
              <MapPinOff className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {number.format(unplaced.length)} wards have no location yet: they are in the list with
              “not on map”. Add a latitude and longitude under{' '}
              <Link to="/masters/geography" className="underline underline-offset-2">
                Masters → Geography
              </Link>
              , or load the boundary files.
            </p>
          )}
        </section>

        <section
          aria-labelledby="ward-list"
          className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-card xl:col-span-4"
        >
          <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
            <h2 id="ward-list" className="text-sm font-semibold">
              Wards by open complaints
            </h2>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
                className="size-3.5 accent-primary"
              />
              All {wards.length > 0 ? number.format(wards.length) : ''}
            </label>
          </header>
          {query.isPending ? (
            <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          ) : listed.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No complaints in this period. Tick “All” to list every ward.
            </p>
          ) : (
            <ul className="max-h-[32rem] divide-y overflow-y-auto">
              {listed.map((w) => (
                <li key={w.code}>
                  <Link
                    to={`/wards/${encodeURIComponent(w.code)}`}
                    className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset"
                  >
                    <span
                      className={cn(
                        'size-2.5 shrink-0 rounded-full',
                        BAND_DOT[band(w.openComplaints)],
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate">{nameOf(w)}</span>
                    {!placed.includes(w) && (
                      <span className="text-[10px] text-muted-foreground">not on map</span>
                    )}
                    <span className="w-16 text-right text-xs tabular-nums">
                      <span className="font-semibold">{number.format(w.openComplaints)}</span> open
                    </span>
                    <span
                      className={cn(
                        'w-16 text-right text-xs tabular-nums',
                        w.overdueComplaints > 0
                          ? 'font-semibold text-critical'
                          : 'text-muted-foreground',
                      )}
                    >
                      {number.format(w.overdueComplaints)} overdue
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function WardLeafletMap({ wards, nameOf }: { wards: MapWard[]; nameOf: (w: MapWard) => string }) {
  const element = useRef<HTMLElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!element.current || map.current) return
    map.current = L.map(element.current, { scrollWheelZoom: false }).setView(
      centre(),
      constituency()?.centre ? 10 : 5,
    )
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    return () => {
      map.current?.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    const group = layer.current
    if (!group || !map.current) return
    group.clearLayers()
    const colour = colours()
    const bounds: L.LatLngExpression[] = []
    for (const w of wards) {
      const b = band(w.openComplaints)
      const style = {
        color: colour[b],
        fillColor: colour[b],
        fillOpacity: b === 'none' ? 0.25 : 0.6,
        weight: 1.5,
      }
      const label = `${nameOf(w)}: ${w.openComplaints} open, ${w.overdueComplaints} overdue`
      let shape: L.Layer
      if (w.boundary) {
        const geo = L.geoJSON(JSON.parse(w.boundary) as GeoJSON.GeoJsonObject, {
          style: () => style,
        })
        const box = geo.getBounds()
        if (box.isValid()) bounds.push(box.getSouthWest(), box.getNorthEast())
        shape = geo
      } else {
        const point: L.LatLngTuple = [w.lat!, w.lon!]
        bounds.push(point)
        shape = L.circleMarker(point, { ...style, radius: 6 + Math.min(w.openComplaints, 20) })
      }
      ;(shape as L.Path)
        .bindTooltip(label)
        .on('click', () => void navigate(`/wards/${encodeURIComponent(w.code)}`))
        .addTo(group)
    }
    if (bounds.length > 1) map.current.fitBounds(L.latLngBounds(bounds), { padding: [24, 24] })
  }, [wards, nameOf, navigate])

  return (
    <section
      ref={element}
      aria-label="Map of wards coloured by open complaints. The list beside it has the same wards."
      className="h-[26rem] w-full sm:h-[32rem]"
    />
  )
}
