import { z } from 'zod'
import { defineMaster } from '../types'
import { columns } from './shared'

export const status = defineMaster({
  key: 'status',
  title: 'Complaint statuses',
  description: 'Workflow statuses. Managed by the system.',
  readOnly: true,
  defaultSort: 'order',
  columns: [
    columns.name,
    columns.code,
    { key: 'order', header: 'Order', type: 'number' },
    { key: 'isFinal', header: 'Final', type: 'yesNo' },
    columns.status,
  ],
  fields: [],
  schema: z.object({}),
})
