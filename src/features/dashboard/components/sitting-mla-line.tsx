import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useConstituency, useElections } from '@/api/constituencyApi'
import { number } from '@/lib/format'
import { useT } from '@/lib/i18n'

/** One line: who the sitting MLA is and by how much they won; the rest is on Election history. */
export function SittingMlaLine() {
  const t = useT()
  const profile = useConstituency()
  const assembly = useElections('AC')
  const mla = profile.data?.mla
  // Latest assembly election the MLA won
  const won = assembly.data?.find((e) => e.winners.some((w) => w.name === mla?.name))

  if (!mla) return null
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border bg-card px-4 py-3 text-sm shadow-card">
      <span>
        {won?.margin
          ? t('dashboard.mla.line', {
              name: mla.name,
              party: mla.partyName,
              year: won.year,
              margin: number.format(won.margin),
            })
          : `${mla.name} (${mla.partyName})`}
      </span>
      <Link
        to="/election-history"
        className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
      >
        {t('dashboard.mla.link')} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </p>
  )
}
