import {
  Building2,
  Download,
  Plus,
  Trash2,
  Trees,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import {
  localBodyService,
  useLocalBodies,
  useLocalBodyChange,
  type LocalBodies,
  type LocalBodyLevel,
  type LocalVillage,
  type NagarParishad,
  type PanchayatSamiti,
} from '@/api/voterRollApi'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { number } from '@/lib/format'
import { useT, type MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** all: every voter; rural: villages (Zilla Parishad, Panchayat Samiti); urban: towns (Nagar Parishad) */
export type LocalArea = 'all' | 'rural' | 'urban'

const LEVEL_LABEL: Record<LocalBodyLevel, MessageKey> = {
  zp_group: 'lb.zpGat',
  ps_gan: 'lb.psGan',
  prabhag: 'lb.prabhag',
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong'
const pct = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : '—')

interface Actions {
  active: string | null
  onPick: (code: string, label: string) => void
  onAdd: (level: LocalBodyLevel, parent: string, parentName: string) => void
  onRemove: (code: string, label: string) => void
}

// ------------------------------------------------------------------ small pieces

function LevelTag({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </span>
  )
}

/** A place name that lists its voters below when clicked */
function PlaceName({
  code,
  name,
  nameMr,
  actions,
  strong,
}: {
  code: string
  name: string
  nameMr: string | null
  actions: Actions
  strong?: boolean
}) {
  const t = useT()
  const on = actions.active === code
  return (
    <button
      type="button"
      onClick={() => actions.onPick(code, name)}
      aria-pressed={on}
      title={t('lb.showVoters')}
      className={cn(
        'min-w-0 truncate text-left underline-offset-4 hover:underline',
        strong ? 'font-semibold' : 'font-medium',
        on && 'text-primary underline',
      )}
    >
      {name}
      {nameMr && nameMr !== name && (
        <span lang="mr" className="ml-1.5 font-normal text-muted-foreground">
          {nameMr}
        </span>
      )}
    </button>
  )
}

function IconAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {children}
    </button>
  )
}

function NumberCells({
  electors,
  male,
  female,
}: {
  electors: number
  male: number
  female: number
}) {
  return (
    <>
      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
        {number.format(electors)}
      </td>
      <td className="hidden px-4 py-2.5 text-right text-muted-foreground tabular-nums sm:table-cell">
        {number.format(male)}
      </td>
      <td className="hidden px-4 py-2.5 text-right text-muted-foreground tabular-nums sm:table-cell">
        {number.format(female)}
      </td>
    </>
  )
}

function TableHead({ first, second }: { first: string; second: string }) {
  const t = useT()
  return (
    <thead className="bg-muted/50 text-xs text-muted-foreground">
      <tr className="border-b text-left">
        <th className="px-4 py-2 font-medium">{first}</th>
        <th className="px-4 py-2 font-medium">{second}</th>
        <th className="px-4 py-2 text-right font-medium">{t('lb.electors')}</th>
        <th className="hidden px-4 py-2 text-right font-medium sm:table-cell">{t('lb.men')}</th>
        <th className="hidden px-4 py-2 text-right font-medium sm:table-cell">{t('lb.women')}</th>
        <th className="w-20 px-2 py-2">
          <span className="sr-only">{t('ui.actions')}</span>
        </th>
      </tr>
    </thead>
  )
}

function Chip({
  children,
  onRemove,
  removeLabel,
}: {
  children: ReactNode
  onRemove: () => void
  removeLabel: string
}) {
  return (
    <li className="flex items-center gap-1 rounded-full border bg-background py-0.5 pr-0.5 pl-2.5 text-xs">
      {children}
      <button
        type="button"
        aria-label={removeLabel}
        title={removeLabel}
        onClick={onRemove}
        className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-critical"
      >
        <X className="size-3" aria-hidden />
      </button>
    </li>
  )
}

/** What to do when nothing is entered yet */
function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
  action: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">{children}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">{action}</div>
    </div>
  )
}

// ------------------------------------------------------------------ tabs

function AreaTabs({
  data,
  area,
  onArea,
}: {
  data: LocalBodies | undefined
  area: LocalArea
  onArea: (area: LocalArea) => void
}) {
  const t = useT()
  const gats = data?.panchayatSamitis.reduce((n, s) => n + s.gats.length, 0) ?? 0
  const gans =
    data?.panchayatSamitis.reduce((n, s) => n + s.gats.reduce((m, g) => m + g.gans.length, 0), 0) ??
    0
  const prabhags = data?.nagarParishads.reduce((n, c) => n + c.prabhags.length, 0) ?? 0
  const tabs: { id: LocalArea; icon: LucideIcon; label: string; value?: number; note: string }[] = [
    {
      id: 'all',
      icon: Users,
      label: t('lb.allVoters'),
      value: data?.electors,
      note: data
        ? t('lb.ruralTown', {
            rural: pct(data.rural.electors, data.electors),
            town: pct(data.urban.electors, data.electors),
          })
        : '',
    },
    {
      id: 'rural',
      icon: Trees,
      label: t('lb.zpPs'),
      value: data?.rural.electors,
      note: t('lb.gatsGans', { gats, gans }),
    },
    {
      id: 'urban',
      icon: Building2,
      label: t('lb.np'),
      value: data?.urban.electors,
      note: t('lb.prabhagCount', { count: prabhags }),
    },
  ]
  return (
    <div role="tablist" aria-label={t('lb.tabs')} className="grid gap-2 sm:grid-cols-3">
      {tabs.map((tab) => {
        const selected = area === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onArea(tab.id)}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none',
              selected
                ? 'border-primary bg-primary/5 shadow-card ring-1 ring-primary/30'
                : 'bg-card hover:border-foreground/25 hover:bg-muted/40',
            )}
          >
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg',
                selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
              )}
            >
              <tab.icon className="size-4.5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-muted-foreground">
                {tab.label}
              </span>
              <span className="block text-xl font-bold tabular-nums">
                {tab.value === undefined ? '—' : number.format(tab.value)}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">{tab.note}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ------------------------------------------------------------------ all voters

function Overview({ data, onArea }: { data: LocalBodies; onArea: (area: LocalArea) => void }) {
  const t = useT()
  const rows = [
    {
      id: 'rural' as const,
      label: t('lb.villagesRow'),
      counts: data.rural,
    },
    { id: 'urban' as const, label: t('lb.townRow'), counts: data.urban },
  ]
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li
            key={r.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[18rem_1fr_7rem_auto]"
          >
            <span className="text-sm font-medium">{r.label}</span>
            <span className="order-last col-span-2 h-2.5 rounded-full bg-muted sm:order-none sm:col-span-1">
              <span
                className="block h-2.5 rounded-full bg-primary"
                style={{ width: pct(r.counts.electors, data.electors).replace('—', '0%') }}
              />
            </span>
            <span className="text-right text-sm tabular-nums">
              <span className="font-semibold">{number.format(r.counts.electors)}</span>{' '}
              <span className="text-xs text-muted-foreground">
                {pct(r.counts.electors, data.electors)}
              </span>
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="hidden sm:inline-flex"
              onClick={() => onArea(r.id)}
            >
              {t('lb.open')}
            </Button>
          </li>
        ))}
      </ul>
      {data.unlinkedParts.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t('lb.unlinked', { parts: data.unlinkedParts.map((u) => u.part).join(', ') })}{' '}
          <Link to="/voter-map" className="underline">
            {t('lb.linkOnMap')}
          </Link>
        </p>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ Zilla Parishad & Panchayat Samiti

function SamitiView({
  samiti,
  onImport,
  ...actions
}: { samiti: PanchayatSamiti; onImport: () => void } & Actions) {
  const t = useT()
  const setGan = useLocalBodyChange(({ village, gan }: { village: string; gan: string | null }) =>
    localBodyService.setGan(village, gan),
  )
  const gans = samiti.gats.flatMap((g) => g.gans.map((n) => ({ ...n, gat: g.name })))
  const assigned = samiti.villageCount - samiti.unassigned.length
  const move = (village: string, gan: string | null) =>
    setGan.mutate({ village, gan }, { onError: (e) => toast.error(errorText(e)) })
  const addGat = (
    <Button
      size="sm"
      variant="outline"
      onClick={() => actions.onAdd('zp_group', samiti.code, samiti.name)}
    >
      <Plus className="size-3.5" aria-hidden /> {t('lb.addGat')}
    </Button>
  )

  return (
    <section aria-label={`${t('lb.samiti')} ${samiti.name}`} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-sm">
          <span className="text-muted-foreground">{t('lb.samiti')} · </span>
          <PlaceName
            code={samiti.code}
            name={samiti.name}
            nameMr={samiti.nameMr}
            actions={actions}
            strong
          />
        </h3>
        <span className="text-xs text-muted-foreground">
          {t('lb.placed', { done: assigned, total: samiti.villageCount })}
        </span>
        <span className="ml-auto">{samiti.gats.length > 0 && addGat}</span>
      </div>

      {samiti.gats.length === 0 ? (
        <EmptyState
          icon={Trees}
          title={t('lb.noGats')}
          action={
            <>
              <Button size="sm" onClick={onImport}>
                <Upload className="size-3.5" aria-hidden /> {t('lb.import')}
              </Button>
              {addGat}
            </>
          }
        >
          {t('lb.noGatsHelp')}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <TableHead first={t('lb.gatGanHead')} second={t('lb.villages')} />
            <tbody>
              {samiti.gats.map((gat) => (
                <GatRows key={gat.code} gat={gat} samiti={samiti} move={move} actions={actions} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {samiti.unassigned.length > 0 && samiti.gats.length > 0 && (
        <details className="group rounded-xl border">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm">
            <span className="font-medium">{t('lb.notInGan')}</span>
            <span className="rounded-full bg-muted px-2 text-xs tabular-nums">
              {samiti.unassigned.length}
            </span>
            <span className="ml-auto text-xs text-muted-foreground group-open:hidden">
              {t('ui.show')}
            </span>
            <span className="ml-auto hidden text-xs text-muted-foreground group-open:inline">
              {t('ui.hide')}
            </span>
          </summary>
          <ul className="grid max-h-72 gap-x-6 overflow-auto border-t px-4 py-2 sm:grid-cols-2 xl:grid-cols-3">
            {samiti.unassigned.map((v) => (
              <li
                key={v.code}
                className="flex items-center gap-2 border-b py-1.5 text-sm last:border-0"
              >
                <span className="min-w-0 flex-1 truncate">
                  <PlaceName code={v.code} name={v.name} nameMr={v.nameMr} actions={actions} />
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {number.format(v.electors)}
                </span>
                <select
                  aria-label={t('lb.ganOf', { name: v.name })}
                  className={`${inputClass} h-7 w-32 text-xs`}
                  value=""
                  onChange={(e) => e.target.value && move(v.code, e.target.value)}
                >
                  <option value="">{t('lb.placeInGan')}</option>
                  {gans.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.name} ({n.gat})
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

function GatRows({
  gat,
  samiti,
  move,
  actions,
}: {
  gat: PanchayatSamiti['gats'][number]
  samiti: PanchayatSamiti
  move: (village: string, gan: string | null) => void
  actions: Actions
}) {
  const t = useT()
  return (
    <>
      <tr className="border-t bg-muted/30">
        <td className="px-4 py-2.5">
          <span className="flex items-center gap-2">
            <LevelTag>{t('lb.zpGat')}</LevelTag>
            <PlaceName
              code={gat.code}
              name={gat.name}
              nameMr={gat.nameMr}
              actions={actions}
              strong
            />
          </span>
        </td>
        <td className="px-4 py-2.5 text-xs text-muted-foreground">
          {t('lb.gansVillages', {
            gans: gat.gans.length,
            villages: gat.gans.reduce((n, g) => n + g.villages.length, 0),
          })}
        </td>
        <NumberCells {...gat} />
        <td className="px-2 py-2.5">
          <span className="flex justify-end">
            <IconAction
              label={t('lb.addGanTo', { name: gat.name })}
              onClick={() => actions.onAdd('ps_gan', gat.code, gat.name)}
            >
              <Plus className="size-4" aria-hidden />
            </IconAction>
            <IconAction
              label={t('lb.deleteNamed', { name: gat.name })}
              onClick={() => actions.onRemove(gat.code, gat.name)}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </IconAction>
          </span>
        </td>
      </tr>
      {gat.gans.length === 0 && (
        <tr className="border-t">
          <td colSpan={6} className="py-2.5 pr-4 pl-10 text-xs text-muted-foreground">
            {t('lb.noGans')}{' '}
            <button
              type="button"
              className="font-medium text-foreground underline"
              onClick={() => actions.onAdd('ps_gan', gat.code, gat.name)}
            >
              {t('lb.addOne')}
            </button>
          </td>
        </tr>
      )}
      {gat.gans.map((gan) => (
        <tr key={gan.code} className="border-t align-top">
          <td className="py-2.5 pr-4 pl-10">
            <span className="flex items-center gap-2">
              <LevelTag>{t('lb.psGan')}</LevelTag>
              <PlaceName code={gan.code} name={gan.name} nameMr={gan.nameMr} actions={actions} />
            </span>
          </td>
          <td className="px-4 py-2">
            <ul className="flex flex-wrap items-center gap-1.5">
              {gan.villages.map((v: LocalVillage) => (
                <Chip
                  key={v.code}
                  removeLabel={t('lb.takeOut', { name: v.name, from: gan.name })}
                  onRemove={() => move(v.code, null)}
                >
                  <PlaceName code={v.code} name={v.name} nameMr={null} actions={actions} />
                  <span className="text-muted-foreground tabular-nums">
                    {number.format(v.electors)}
                  </span>
                  {v.sharedParts.length > 0 && (
                    <span title={t('lb.sharedPart', { parts: v.sharedParts.join(', ') })}>*</span>
                  )}
                </Chip>
              ))}
              {samiti.unassigned.length > 0 && (
                <li>
                  <select
                    aria-label={t('lb.addVillageTo', { name: gan.name })}
                    className={`${inputClass} h-7 w-40 text-xs`}
                    value=""
                    onChange={(e) => e.target.value && move(e.target.value, gan.code)}
                  >
                    <option value="">{t('lb.addVillage')}</option>
                    {samiti.unassigned.map((v) => (
                      <option key={v.code} value={v.code}>
                        {v.name}
                        {v.nameMr ? ` (${v.nameMr})` : ''}
                      </option>
                    ))}
                  </select>
                </li>
              )}
            </ul>
          </td>
          <NumberCells {...gan} />
          <td className="px-2 py-2">
            <span className="flex justify-end">
              <IconAction
                label={t('lb.deleteNamed', { name: gan.name })}
                onClick={() => actions.onRemove(gan.code, gan.name)}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </IconAction>
            </span>
          </td>
        </tr>
      ))}
    </>
  )
}

// ------------------------------------------------------------------ Nagar Parishad

function CouncilView({
  council,
  onImport,
  ...actions
}: { council: NagarParishad; onImport: () => void } & Actions) {
  const t = useT()
  const setPrabhag = useLocalBodyChange(
    ({ part, prabhag }: { part: number; prabhag: string | null }) =>
      localBodyService.setPrabhag(part, prabhag),
  )
  const move = (part: number, prabhag: string | null) =>
    setPrabhag.mutate({ part, prabhag }, { onError: (e) => toast.error(errorText(e)) })
  const addPrabhag = (
    <Button
      size="sm"
      variant="outline"
      onClick={() => actions.onAdd('prabhag', council.code, council.name)}
    >
      <Plus className="size-3.5" aria-hidden /> {t('lb.addPrabhag')}
    </Button>
  )
  const range =
    council.partFrom !== null
      ? t('lb.partsRange', { from: council.partFrom, to: council.partTo ?? '' })
      : null

  return (
    <section aria-label={council.name} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-sm">
          <span className="text-muted-foreground">{t('lb.np')} · </span>
          <PlaceName
            code={council.code}
            name={council.name}
            nameMr={council.nameMr}
            actions={actions}
            strong
          />
        </h3>
        <span className="text-xs text-muted-foreground">
          {range && `${t('lb.roll', { range })} · `}
          {t('lb.partsLoaded', { count: council.partNumbers.length })}
        </span>
        <span className="ml-auto">{council.prabhags.length > 0 && addPrabhag}</span>
      </div>

      {council.electors === 0 && (
        <p className="rounded-lg bg-muted/50 px-4 py-2.5 text-sm text-muted-foreground">
          {t('lb.townNone', { range: range ? ` (${range})` : '' })}{' '}
          <Link to="/documents" className="font-medium text-foreground underline">
            {t('lb.townNoneLink')}
          </Link>
        </p>
      )}

      {council.prabhags.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t('lb.noPrabhags')}
          action={
            <>
              <Button size="sm" onClick={onImport}>
                <Upload className="size-3.5" aria-hidden /> {t('lb.import')}
              </Button>
              {addPrabhag}
            </>
          }
        >
          {t('lb.noPrabhagsHelp')}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <TableHead first={t('lb.prabhag')} second={t('lb.partsOfRoll')} />
            <tbody className="divide-y">
              {council.prabhags.map((p) => (
                <tr key={p.code} className="align-top">
                  <td className="px-4 py-2.5">
                    <PlaceName
                      code={p.code}
                      name={p.name}
                      nameMr={p.nameMr}
                      actions={actions}
                      strong
                    />
                  </td>
                  <td className="px-4 py-2">
                    <ul className="flex flex-wrap items-center gap-1.5">
                      {p.partNumbers.map((n) => (
                        <Chip
                          key={n}
                          removeLabel={t('lb.takePartOut', { n, name: p.name })}
                          onRemove={() => move(n, null)}
                        >
                          {t('lb.part', { n })}
                        </Chip>
                      ))}
                      {council.unassignedParts.length > 0 && (
                        <li>
                          <select
                            aria-label={t('lb.addPartTo', { name: p.name })}
                            className={`${inputClass} h-7 w-36 text-xs`}
                            value=""
                            onChange={(e) => e.target.value && move(Number(e.target.value), p.code)}
                          >
                            <option value="">{t('lb.addPart')}</option>
                            {council.unassignedParts.map((u) => (
                              <option key={u.part} value={u.part}>
                                {t('lb.part', { n: u.part })} ({number.format(u.electors)})
                              </option>
                            ))}
                          </select>
                        </li>
                      )}
                      {p.partNumbers.length === 0 && council.unassignedParts.length === 0 && (
                        <li className="text-xs text-muted-foreground">{t('lb.noParts')}</li>
                      )}
                    </ul>
                  </td>
                  <NumberCells {...p} />
                  <td className="px-2 py-2">
                    <span className="flex justify-end">
                      <IconAction
                        label={t('lb.deleteNamed', { name: p.name })}
                        onClick={() => actions.onRemove(p.code, p.name)}
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </IconAction>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {council.unassignedParts.length > 0 && council.prabhags.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t('lb.notInPrabhag', {
            parts: council.unassignedParts.map((u) => t('lb.part', { n: u.part })).join(', '),
          })}
        </p>
      )}
    </section>
  )
}

// ------------------------------------------------------------------ add dialog

function AddDialog({
  target,
  onClose,
}: {
  target: { level: LocalBodyLevel; parent: string; parentName: string } | null
  onClose: () => void
}) {
  const t = useT()
  const ids = { name: useId(), mr: useId() }
  const add = useLocalBodyChange(localBodyService.add)
  const label = target ? t(LEVEL_LABEL[target.level]) : ''
  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      title={t('lb.addTitle', { level: label })}
      description={target ? t('lb.inside', { name: target.parentName }) : undefined}
      size="sm"
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!target) return
          const form = new FormData(e.currentTarget)
          add.mutate(
            {
              level: target.level,
              parent: target.parent,
              name: String(form.get('name') ?? '').trim(),
              nameMr: String(form.get('nameMr') ?? '').trim() || undefined,
            },
            {
              onSuccess: () => {
                toast.success(t('lb.added', { level: label }))
                onClose()
              },
              onError: (err) => toast.error(errorText(err)),
            },
          )
        }}
      >
        <label htmlFor={ids.name} className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t('lb.nameEn')}
          <input
            id={ids.name}
            name="name"
            required
            maxLength={150}
            className={inputClass}
            placeholder={target?.level === 'prabhag' ? 'Prabhag 1' : 'Talegaon'}
          />
        </label>
        <label htmlFor={ids.mr} className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t('lb.nameMr')}
          <input id={ids.mr} name="nameMr" lang="mr" maxLength={150} className={inputClass} />
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {t('ui.cancel')}
          </Button>
          <Button type="submit" size="sm" loading={add.isPending}>
            {t('ui.add')}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

// ------------------------------------------------------------------ panel

/**
 * Voters by local body. Three tabs, each filtering the voter list below: all voters; villages (Panchayat Samiti →
 * Zilla Parishad gat → Panchayat Samiti gan → village); the town (Nagar Parishad → prabhag). Clicking a gat, gan,
 * village or prabhag narrows the list to it. The gats, gans and prabhags come from the State Election
 * Commission's list: entered here or imported as a CSV.
 */
export function LocalBodiesPanel({
  area,
  onArea,
  active,
  onPick,
}: {
  area: LocalArea
  onArea: (area: LocalArea) => void
  active: string | null
  onPick: (code: string, label: string) => void
}) {
  const t = useT()
  const tree = useLocalBodies()
  const [adding, setAdding] = useState<{
    level: LocalBodyLevel
    parent: string
    parentName: string
  } | null>(null)
  const [removing, setRemoving] = useState<{ code: string; label: string } | null>(null)
  const remove = useLocalBodyChange(localBodyService.remove)
  const importCsv = useLocalBodyChange(localBodyService.importCsv)
  const file = useRef<HTMLInputElement>(null)
  const pickFile = () => file.current?.click()

  const actions: Actions = {
    active,
    onPick,
    onAdd: (level, parent, parentName) => setAdding({ level, parent, parentName }),
    onRemove: (code, label) => setRemoving({ code, label }),
  }

  const downloadTemplate = async () => {
    try {
      const text = await localBodyService.template()
      const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }))
      const a = Object.assign(document.createElement('a'), {
        href: url,
        download: 'local_bodies.csv',
      })
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast.error(errorText(e))
    }
  }

  const onFile = async (picked: File | undefined) => {
    if (!picked) return
    const text = await picked.text()
    importCsv.mutate(text, {
      onSuccess: (r) =>
        toast.success(t('lb.imported', { added: r.added, found: r.found }), {
          description: t('lb.importedNote', { villages: r.villages, parts: r.parts }),
        }),
      onError: (e) => toast.error(t('lb.nothingImported'), { description: errorText(e) }),
    })
    if (file.current) file.current.value = ''
  }

  const data = tree.data

  return (
    <Panel
      title={t('lb.title')}
      action={
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => void downloadTemplate()}>
            <Download className="size-3.5" aria-hidden /> {t('lb.template')}
          </Button>
          <Button size="sm" variant="outline" loading={importCsv.isPending} onClick={pickFile}>
            <Upload className="size-3.5" aria-hidden /> {t('lb.import')}
          </Button>
          <input
            ref={file}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            aria-label={t('lb.csvFile')}
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-5 p-4">
        <AreaTabs data={data} area={area} onArea={onArea} />

        <div role="tabpanel" aria-label={t('lb.details')} className="flex flex-col gap-6">
          {tree.isError ? (
            <p className="text-sm">
              {t('lb.loadError')} {tree.error.message}
            </p>
          ) : !data ? (
            <Loader variant="inline" />
          ) : area === 'all' ? (
            <Overview data={data} onArea={onArea} />
          ) : area === 'rural' ? (
            data.panchayatSamitis.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('lb.noTehsil')}</p>
            ) : (
              data.panchayatSamitis.map((s) => (
                <SamitiView key={s.code} samiti={s} onImport={pickFile} {...actions} />
              ))
            )
          ) : data.nagarParishads.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('lb.noCouncil')}</p>
          ) : (
            data.nagarParishads.map((c) => (
              <CouncilView key={c.code} council={c} onImport={pickFile} {...actions} />
            ))
          )}
        </div>

        {data && area !== 'all' && (
          <p className="text-xs text-muted-foreground">
            {area === 'rural' ? t('lb.listShowsVillage') : t('lb.listShowsTown')}
            {area === 'rural' && ` ${t('lb.sharedNote')}`}
          </p>
        )}
      </div>

      <AddDialog target={adding} onClose={() => setAdding(null)} />
      <ConfirmDialog
        open={removing !== null}
        title={t('lb.deleteTitle', { name: removing?.label ?? '' })}
        message={t('lb.deleteMessage')}
        confirmLabel={t('ui.delete')}
        destructive
        busy={remove.isPending}
        onConfirm={() =>
          removing &&
          remove.mutate(removing.code, {
            onSuccess: () => {
              toast.success(t('lb.deleted', { name: removing.label }))
              setRemoving(null)
            },
            onError: (e) => {
              toast.error(errorText(e))
              setRemoving(null)
            },
          })
        }
        onClose={() => setRemoving(null)}
      />
    </Panel>
  )
}
