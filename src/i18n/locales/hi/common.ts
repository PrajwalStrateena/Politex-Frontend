import type { common as en } from '../en/common'
import type { Translation } from '../../types'

export const common: Translation<typeof en> = {
  language: 'भाषा',
  languages: { en: 'English', hi: 'हिन्दी', mr: 'मराठी' },
  role: 'भूमिका',
  roles: { admin: 'व्यवस्थापक', operator: 'संचालक', viewer: 'दर्शक' },
  loading: 'लोड हो रहा है…',
  cancel: 'रद्द करें',
  save: 'सहेजें',
  delete: 'हटाएँ',
  close: 'बंद करें',
  confirm: 'पुष्टि करें',
  yes: 'हाँ',
  no: 'नहीं',
}
