import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

export const priority = defineMaster({
  key: 'priority',
  title: 'Priorities',
  description: 'Complaint priorities and their default resolution time.',
  defaultSort: 'level',
  columns: [
    columns.name,
    columns.code,
    { key: 'level', header: 'Level', type: 'number' },
    { key: 'slaHours', header: 'Default SLA', type: 'hours' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.name(),
    { name: 'level', label: 'Level (1 = most urgent)', type: 'number', required: true },
    { name: 'slaHours', label: 'Default SLA (hours)', type: 'number', required: true },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    level: fieldSchemas.number('Level', 1, 9),
    slaHours: fieldSchemas.number('SLA hours', 1, 720),
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    ...nameImport,
    Level: 'level',
    'SLA hours': 'slaHours',
    Active: 'active',
  },
})
