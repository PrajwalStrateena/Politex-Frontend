import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { preferenceStorage } from '@/lib/storage'

interface UiState {
  /** Desktop: sidebar shrunk to icons only (remembered for the session) */
  sidebarCollapsed: boolean
  /** Mobile: sidebar drawer open */
  mobileSidebarOpen: boolean
  toggleSidebarCollapsed: () => void
  setMobileSidebarOpen: (open: boolean) => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
    }),
    {
      name: 'ui',
      storage: preferenceStorage,
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }),
    },
  ),
)
