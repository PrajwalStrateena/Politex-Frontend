import { z } from 'zod'
import { defineMaster } from '../types'
import { columns } from './shared'

export const language = defineMaster({
  key: 'language',
  title: 'Languages',
  description: 'Languages citizens can use. Managed by the system.',
  readOnly: true,
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    { key: 'nativeName', header: 'Native name' },
    { key: 'script', header: 'Script' },
    columns.status,
  ],
  fields: [],
  schema: z.object({}),
})
