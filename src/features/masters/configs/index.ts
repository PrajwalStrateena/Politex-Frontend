import type { MasterConfig } from '../types'
import { cadre } from './cadre'
import { complaint } from './complaint'
import { constituency } from './constituency'
import { department } from './department'
import { geography } from './geography'
import { language } from './language'
import { priority } from './priority'
import { role } from './role'
import { status } from './status'
import { user } from './user'

/** Every master, one file each. Add a new one here and in the Masters sub-menu (src/config/navigation.ts). */
export const masters: MasterConfig[] = [
  constituency,
  geography,
  complaint,
  priority,
  status,
  department,
  user,
  role,
  cadre,
  language,
]

export function getMaster(key: string | undefined) {
  return masters.find((m) => m.key === key)
}
