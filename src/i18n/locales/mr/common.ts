import type { common as en } from '../en/common'
import type { Translation } from '../../types'

export const common: Translation<typeof en> = {
  language: 'भाषा',
  languages: { en: 'English', hi: 'हिन्दी', mr: 'मराठी' },
  role: 'भूमिका',
  roles: { admin: 'प्रशासक', operator: 'संचालक', viewer: 'पाहणारे' },
  loading: 'लोड होत आहे…',
  cancel: 'रद्द करा',
  save: 'जतन करा',
  delete: 'हटवा',
  close: 'बंद करा',
  confirm: 'पुष्टी करा',
  yes: 'होय',
  no: 'नाही',
}
