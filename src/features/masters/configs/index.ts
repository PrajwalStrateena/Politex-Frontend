import type { MasterConfig } from '../types'
import { cadre } from './cadre'
import { category } from './category'
import { channel } from './channel'
import { constituency } from './constituency'
import { department } from './department'
import { geography } from './geography'
import { holiday } from './holiday'
import { language } from './language'
import { officer } from './officer'
import { priority } from './priority'
import { role } from './role'
import { scheme } from './scheme'
import { status } from './status'
import { template } from './template'
import { user } from './user'

/** Every master, one file each. Add a new one here and in the Masters sub-menu (src/config/navigation.ts). */
export const masters: MasterConfig[] = [
  constituency,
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

export function getMaster(key: string | undefined) {
  return masters.find((m) => m.key === key)
}
