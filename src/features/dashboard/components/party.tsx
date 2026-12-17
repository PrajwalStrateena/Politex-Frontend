import { cn } from '@/lib/utils'

const TOKENS: Record<string, string> = {
  SHS: 'shs',
  SS: 'ss',
  'SS(UBT)': 'ssubt',
  BJP: 'bjp',
  INC: 'inc',
  'INC(I)': 'inc',
  'IC(S)': 'inc',
  NCP: 'ncp',
  VBA: 'vba',
  BSP: 'bsp',
  MNS: 'mns',
  CPI: 'left',
  IND: 'ind',
  NOTA: 'nota',
}

/** Theme token for a party's colour (see styles/index.css) */
// oxlint-disable-next-line react/only-export-components -- tiny helper shared by the party chips
export const partyColor = (code: string | null | undefined) =>
  `var(--color-party-${TOKENS[code ?? ''] ?? 'other'})`

/** Party code with its colour dot. Colour never carries meaning alone: the code is always shown. */
export function PartyTag({
  code,
  name,
  className,
}: {
  code: string
  name?: string | null
  className?: string
}) {
  return (
    <span
      title={name ?? undefined}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border bg-card px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap',
        className,
      )}
    >
      <span className="size-2 rounded-full" style={{ background: partyColor(code) }} aria-hidden />
      {code}
    </span>
  )
}

/** Initials avatar ringed in the party colour */
export function PartyAvatar({
  name,
  party,
  size = 40,
}: {
  name: string
  party: string
  size?: number
}) {
  const initials = name
    .replace(/\(.*?\)/g, '')
    .split(/[\s.-]+/)
    .filter((w) => w.length > 1)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-card font-semibold text-foreground"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        boxShadow: `0 0 0 2px ${partyColor(party)}`,
      }}
    >
      {initials}
    </span>
  )
}
