import type { ConstituencyProfile } from '@/api/constituencyApi'
import { formatDate, number } from '@/lib/format'

/** Census and electoral figures, each with the area and year it describes. */
export function ProfileFacts({ profile }: { profile: ConstituencyProfile }) {
  const sources = new Map(profile.sources.map((s) => [s.id, s]))
  return (
    <div className="flex flex-col">
      <dl className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-y-0">
        {profile.facts.map((f) => (
          <div key={f.key} className="flex flex-col gap-0.5 border-b px-4 py-2 text-xs">
            <dt className="text-muted-foreground">
              {f.label} · {f.area}
              {f.year && ` (${f.year})`}
            </dt>
            <dd className="font-semibold tabular-nums">
              {f.value !== null ? `${number.format(f.value)}${f.unit ? ` ${f.unit}` : ''}` : f.text}
            </dd>
          </div>
        ))}
      </dl>
      <p className="px-4 py-2 text-[11px] text-muted-foreground">
        Sources:{' '}
        {[...new Set(profile.facts.map((f) => f.sourceId))].map((id, i) => {
          const s = sources.get(id)
          return (
            s && (
              <span key={id}>
                {i > 0 && ', '}
                <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                  {s.title}
                </a>{' '}
                (last updated {formatDate(s.retrievedOn)})
              </span>
            )
          )
        })}
      </p>
    </div>
  )
}
