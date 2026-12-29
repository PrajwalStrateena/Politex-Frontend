import { ChartColumnBig, ChevronDown } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useLanguage, useT } from '@/lib/i18n'
import { REPORT_PROMPTS } from '../data/report-prompts'

/** "Reports" next to the message box: ready-made report prompts, grouped, in the user's language */
export function ReportPromptsMenu({
  disabled,
  onPick,
}: {
  disabled?: boolean
  onPick: (prompt: string) => void
}) {
  const { language } = useLanguage()
  const t = useT()
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        disabled={disabled}
        className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:opacity-50"
      >
        <ChartColumnBig className="size-3.5" aria-hidden />
        {t('chat.reports.button')}
        <ChevronDown className="size-3" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 max-h-[min(28rem,var(--radix-dropdown-menu-content-available-height))] w-80 overflow-y-auto rounded-xl border bg-card p-1.5 text-sm shadow-card"
        >
          <p className="px-2 pt-1 pb-2 text-xs text-muted-foreground">{t('chat.reports.hint')}</p>
          {REPORT_PROMPTS[language].map((group) => (
            <DropdownMenu.Group key={group.title} className="mb-1">
              <DropdownMenu.Label className="px-2 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                {group.title}
              </DropdownMenu.Label>
              {group.items.map((item) => (
                <DropdownMenu.Item
                  key={item.label}
                  onSelect={() => onPick(item.prompt)}
                  className="cursor-pointer rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-muted"
                >
                  {item.label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Group>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
