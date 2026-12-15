import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas } from './shared'

const holidayTypes = [
  { value: 'public', label: 'Public' },
  { value: 'optional', label: 'Optional' },
  { value: 'local', label: 'Local' },
]

export const holiday = defineMaster({
  key: 'holiday',
  title: 'Holidays',
  description: 'Days excluded from SLA calculations.',
  defaultSort: 'date',
  columns: [
    columns.plainName,
    columns.code,
    { key: 'date', header: 'Date', type: 'date' },
    { key: 'type', header: 'Type', filter: { options: holidayTypes } },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'type', label: 'Type', type: 'select', options: holidayTypes, required: true },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    date: fieldSchemas.date('Date'),
    type: z.enum(['public', 'optional', 'local'], { error: 'Choose public, optional or local' }),
    active: fieldSchemas.active,
  }),
  importMapping: { Code: 'code', Name: 'name', Date: 'date', Type: 'type', Active: 'active' },
})
