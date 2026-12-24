import type { DocStatus, DocType } from '@/api/documentsApi'
import { number } from '@/lib/format'

export const DOC_TYPE_LABEL: Record<DocType, string> = {
  VOTER_ROLL: 'Voter roll',
  FORM20: 'Form 20',
  TABLE: 'Table',
}

export const STATUS_LABEL: Record<DocStatus, string> = {
  UPLOADED: 'Not read yet',
  READING: 'Reading…',
  READ: 'Read: check and save',
  STOPPED: 'Stopped',
  SAVED: 'Saved',
}

export const rupees = (value: number) =>
  value < 1 ? '< ₹1' : `₹${number.format(Math.round(value))}`
