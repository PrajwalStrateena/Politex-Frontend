import { CornerDownLeft, FileSearch, Search, Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command'
import { mainNavigation, type NavItem } from '@/config/navigation'
import { useT } from '@/lib/i18n'
import { useTerm } from '@/lib/i18n/terms'

/** A complaint number as staff type it: "CMP-0034", "cmp 34", "34" → CMP-0034 */
function ticketFrom(text: string) {
  const match = text.trim().match(/^(?:cmp[\s-]*)?(\d{1,6})$/i)
  return match ? `CMP-${match[1]!.padStart(4, '0')}` : null
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/**
 * Ctrl+K (⌘K on a Mac) from anywhere: jump to any page or master, open a complaint by its number,
 * or search complaints for what was typed. The header search box opens it too.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const navigate = useNavigate()
  const t = useT()
  const tt = useTerm()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const go = (path: string) => {
    setOpen(false)
    setText('')
    navigate(path)
  }
  const label = (item: NavItem) => (item.labelKey ? t(item.labelKey) : tt(item.label))
  const ticket = ticketFrom(text)
  const query = text.trim()

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative mr-1 hidden h-8 w-64 items-center gap-2 rounded-md border bg-background pr-2 pl-2.5 text-xs text-muted-foreground shadow-xs transition-colors hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:outline-none md:flex"
      >
        <Search className="size-3.5" aria-hidden />
        <span className="flex-1 text-left">{tt('Search…')}</span>
        <kbd className="pointer-events-none rounded border bg-muted px-1 font-mono text-[10px]">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) setText('')
        }}
        title="Search Politex"
        description="Go to a page, open a complaint by its number, or search complaints."
      >
        <Command>
          <CommandInput
            value={text}
            onValueChange={setText}
            placeholder="Go to a page, or type a complaint number (CMP-0034)…"
          />
          <CommandList>
            <CommandEmpty>Nothing found.</CommandEmpty>
            {query && (
              <CommandGroup heading="Complaints">
                {ticket && (
                  <CommandItem
                    value={`open ${ticket} ${query}`}
                    onSelect={() => go(`/grievances/${ticket}`)}
                  >
                    <Ticket aria-hidden />
                    Open complaint {ticket}
                    <CommandShortcut>
                      <CornerDownLeft className="size-3" aria-hidden />
                    </CommandShortcut>
                  </CommandItem>
                )}
                <CommandItem
                  value={`search complaints ${query}`}
                  onSelect={() => go(`/grievances?q=${encodeURIComponent(query)}`)}
                >
                  <FileSearch aria-hidden />
                  Search complaints for “{query}”
                </CommandItem>
              </CommandGroup>
            )}
            {mainNavigation.map((section) => (
              <CommandGroup
                key={section.title}
                heading={section.titleKey ? t(section.titleKey) : section.title}
              >
                {section.items.flatMap((item) => [
                  <CommandItem
                    key={item.path}
                    value={`${label(item)} ${item.label} ${item.path}`}
                    onSelect={() => go(item.path)}
                  >
                    <item.icon aria-hidden />
                    {label(item)}
                  </CommandItem>,
                  ...(item.children ?? []).map((child) => (
                    <CommandItem
                      key={child.path}
                      value={`${label(child)} ${child.label} ${label(item)} ${child.path}`}
                      onSelect={() => go(child.path)}
                    >
                      <child.icon aria-hidden />
                      <span className="text-muted-foreground">{label(item)} /</span> {label(child)}
                    </CommandItem>
                  )),
                ])}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
