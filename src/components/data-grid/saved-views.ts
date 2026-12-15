import type { SavedView, ViewStore } from './types'

const storageKey = (gridId: string) => `grid-views:${gridId}`

function read(gridId: string): SavedView[] {
  try {
    const raw = localStorage.getItem(storageKey(gridId))
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as SavedView[]) : []
  } catch {
    return []
  }
}

function write(gridId: string, views: SavedView[]) {
  try {
    localStorage.setItem(storageKey(gridId), JSON.stringify(views))
  } catch {
    // Storage full or blocked: views simply aren't persisted
  }
}

/** Saved views in localStorage, per grid id. Same name overwrites. */
export const localViewStore: ViewStore = {
  list: (gridId) => read(gridId),
  save: (gridId, view) => {
    const others = read(gridId).filter(
      (v) => v.id !== view.id && v.name.toLocaleLowerCase() !== view.name.toLocaleLowerCase(),
    )
    write(
      gridId,
      [...others, view].sort((a, b) => a.name.localeCompare(b.name)),
    )
  },
  remove: (gridId, viewId) =>
    write(
      gridId,
      read(gridId).filter((v) => v.id !== viewId),
    ),
}

export function createViewId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
