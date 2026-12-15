import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { can, type Permission, type Role } from '@/lib/permissions'
import { preferenceStorage } from '@/lib/storage'

interface SessionState {
  /** Mock signed-in role until real auth exists; switchable on /styleguide/grid */
  role: Role
  setRole: (role: Role) => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      role: 'admin',
      setRole: (role) => set({ role }),
    }),
    { name: 'session', storage: preferenceStorage },
  ),
)

/** Whether the current user holds `permission` (undefined = always allowed). */
export function useCan(permission: Permission | undefined) {
  return useSessionStore((s) => can(s.role, permission))
}
