import { createJSONStorage } from 'zustand/middleware'

/**
 * Where persisted UI preferences live. sessionStorage keeps them for the
 * current tab only: they survive reloads but reset when the tab is closed.
 * Swap to `localStorage` here to remember them across visits instead.
 */
export const preferenceStorage = createJSONStorage(() => sessionStorage)
