import type { MasterConfig } from '../types'
import { category, channel, priority, status } from './complaints'
import { geography } from './geography'
import { cadre, department, officer, role, user } from './organisation'
import { holiday, language, scheme, template } from './reference'

/** Every master, in menu order. Add a new config here to give it a route and a menu entry. */
export const masters: MasterConfig[] = [
  geography,
  category,
  priority,
  status,
  channel,
  department,
  officer,
  user,
  role,
  cadre,
  language,
  scheme,
  holiday,
  template,
]

export const MASTER_GROUPS = ['Geography', 'Complaints', 'Organisation', 'Reference'] as const

export function getMaster(key: string | undefined) {
  return masters.find((m) => m.key === key)
}
