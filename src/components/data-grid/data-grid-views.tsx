import Dialog from '@mui/material/Dialog'
import Popover from '@mui/material/Popover'
import { Bookmark, Plus, Trash2 } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { createViewId } from './saved-views'
import type { SavedView, ViewStore } from './types'

interface DataGridViewsProps {
  gridId: string
  store: ViewStore
  /** Snapshot of the current query + layout to save */
  capture: () => Omit<SavedView, 'id' | 'name' | 'createdAt'>
  onApply: (view: SavedView) => void
}

/** Saved views menu: apply, save current, delete. */
export function DataGridViews({ gridId, store, capture, onApply }: DataGridViewsProps) {
  const { t } = useTranslation(['grid', 'common'])
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [views, setViews] = useState<SavedView[]>([])
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const nameId = useId()
  const menuId = useId()

  const open = (el: HTMLElement) => {
    setViews(store.list(gridId))
    setAnchor(el)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    store.save(gridId, {
      id: createViewId(),
      name: trimmed,
      createdAt: new Date().toISOString(),
      ...capture(),
    })
    toast.success(t('viewSaved', { name: trimmed }))
    setNaming(false)
    setName('')
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-8 px-2.5 text-xs"
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? menuId : undefined}
        onClick={(e) => open(e.currentTarget)}
      >
        <Bookmark className="size-3.5" aria-hidden />
        {t('views')}
      </Button>

      <Popover
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': t('views'),
            className:
              'mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-xl border bg-card p-1.5 shadow-card',
          },
        }}
      >
        {views.length === 0 ? (
          <p className="px-2 py-2 text-xs text-muted-foreground">{t('noViews')}</p>
        ) : (
          <ul className="flex flex-col">
            {views.map((view) => (
              <li key={view.id} className="flex items-center gap-1">
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  onClick={() => {
                    onApply(view)
                    setAnchor(null)
                  }}
                >
                  {view.name}
                </button>
                <button
                  type="button"
                  aria-label={t('deleteView', { name: view.name })}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-critical focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  onClick={() => {
                    store.remove(gridId, view.id)
                    setViews(store.list(gridId))
                  }}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="mt-1 flex w-full items-center gap-2 rounded-md border-t px-2 py-1.5 text-left text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          onClick={() => {
            setAnchor(null)
            setNaming(true)
          }}
        >
          <Plus className="size-3.5" aria-hidden />
          {t('saveView')}
        </button>
      </Popover>

      <Dialog
        open={naming}
        onClose={() => setNaming(false)}
        aria-labelledby={`${nameId}-title`}
        slotProps={{
          paper: { className: 'w-full max-w-sm rounded-xl border bg-card p-4' },
          transition: { onEntered: () => nameRef.current?.focus() },
        }}
      >
        <form onSubmit={save} className="flex flex-col gap-3">
          <h2 id={`${nameId}-title`} className="text-sm font-semibold">
            {t('saveView')}
          </h2>
          <label htmlFor={nameId} className="sr-only">
            {t('viewName')}
          </label>
          <input
            id={nameId}
            ref={nameRef}
            maxLength={60}
            placeholder={t('viewName')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setNaming(false)}>
              {t('common:cancel')}
            </Button>
            <Button type="submit" size="sm" disabled={!name.trim()}>
              {t('common:save')}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
