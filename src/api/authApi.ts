import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Types — Politex-Backend app/api/routes/auth.py
// ---------------------------------------------------------------------------

export type Permission =
  | 'masters.manage'
  | 'users.manage'
  | 'grievances.view'
  | 'grievances.assign'
  | 'grievances.close'
  | 'cadre.manage'
  | 'reports.view'
  | 'pii.reveal'
  | 'events.view'
  | 'events.manage'
  | 'expenses.view'
  | 'expenses.manage'
  | 'documents.read'
  | 'campaign.view'

export interface SessionUser {
  code: string
  name: string
  email: string
  role: string
  roleName: string
  permissions: Permission[]
  /** Field staff only see complaints in this place */
  geoScope: string | null
  geoScopeName: string | null
  department: string | null
  mustChangePassword: boolean
}

export interface ResetPasswordResult {
  code: string
  email: string
  temporaryPassword: string
  message: string
}

export const authService = {
  me: () => apiClient.get<SessionUser>('/auth/me'),
  login: (email: string, password: string) =>
    apiClient.post<{ user: SessionUser; expiresAt: string }>('/auth/login', { email, password }),
  logout: () => apiClient.post<void>('/auth/logout'),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post<void>('/auth/change-password', { currentPassword, newPassword }),
  resetPassword: (code: string) =>
    apiClient.post<ResetPasswordResult>(`/auth/users/${code}/reset-password`),
}

export const authKeys = { me: ['auth', 'me'] as const }

/** The signed-in user. A 401 means nobody is signed in. */
export const useMe = () =>
  useQuery({
    queryKey: authKeys.me,
    queryFn: authService.me,
    retry: false,
    staleTime: 5 * 60_000,
  })

/** Permission checks for hiding buttons. The server enforces the same rules on every call. */
export function usePermissions() {
  const me = useMe()
  const permissions = new Set(me.data?.permissions ?? [])
  return {
    user: me.data,
    can: (permission: Permission) => permissions.has(permission),
  }
}

export function useAuthMutations() {
  const queryClient = useQueryClient()
  return {
    login: useMutation({
      mutationFn: ({ email, password }: { email: string; password: string }) =>
        authService.login(email, password),
      onSuccess: ({ user }) => {
        // Nothing from a previous user's session may show for the new one
        queryClient.clear()
        queryClient.setQueryData(authKeys.me, user)
      },
    }),
    logout: useMutation({
      mutationFn: authService.logout,
      onSettled: () => {
        queryClient.clear()
        void queryClient.invalidateQueries({ queryKey: authKeys.me })
      },
    }),
    changePassword: useMutation({
      mutationFn: ({ current, next }: { current: string; next: string }) =>
        authService.changePassword(current, next),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.me }),
    }),
    resetPassword: useMutation({ mutationFn: authService.resetPassword }),
  }
}
