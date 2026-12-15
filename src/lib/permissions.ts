/**
 * Mock permission model until the backend provides one. Permission keys are
 * dot-separated, e.g. `masters.department.update` or `pii.reveal`; grants may
 * use `*` for one segment or a trailing `*` for "everything below".
 */

export const ROLES = ['admin', 'operator', 'viewer'] as const
export type Role = (typeof ROLES)[number]

export type Permission = string

const grants: Record<Role, Permission[]> = {
  admin: ['*'],
  operator: [
    'masters.*.view',
    'masters.*.create',
    'masters.*.update',
    'masters.*.deactivate',
    'masters.*.import',
    'masters.*.export',
  ],
  viewer: ['masters.*.view', 'masters.*.export'],
}

function matches(grant: string, permission: string) {
  if (grant === '*') return true
  const g = grant.split('.')
  const p = permission.split('.')
  for (let i = 0; i < g.length; i++) {
    if (g[i] === '*' && i === g.length - 1) return true
    if (g[i] !== '*' && g[i] !== p[i]) return false
  }
  return g.length === p.length
}

export function can(role: Role, permission: Permission | undefined) {
  if (!permission) return true
  return grants[role].some((grant) => matches(grant, permission))
}
