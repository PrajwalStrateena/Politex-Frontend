import { z } from 'zod'
import { defineMaster } from '../types'
import { columns } from './shared'

export const channel = defineMaster({
  key: 'channel',
  title: 'Channels',
  description: 'Where complaints come from. Managed by the system.',
  readOnly: true,
  defaultSort: 'name.en',
  columns: [columns.name, columns.code, columns.status],
  fields: [],
  schema: z.object({}),
})
