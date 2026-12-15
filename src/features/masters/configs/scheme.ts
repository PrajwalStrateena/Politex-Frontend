import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

export const scheme = defineMaster({
  key: 'scheme',
  title: 'Schemes',
  description: 'Government schemes complaints can be linked to.',
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    {
      key: 'departmentName',
      header: 'Department',
      filter: { key: 'departmentId', source: 'department' },
    },
    { key: 'startDate', header: 'Start', type: 'date' },
    { key: 'endDate', header: 'End', type: 'date' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.name(),
    {
      name: 'departmentId',
      label: 'Department',
      type: 'async-select',
      source: 'department',
      required: true,
    },
    { name: 'startDate', label: 'Start date', type: 'date', required: true },
    { name: 'endDate', label: 'End date', type: 'date', help: 'Leave empty if ongoing.' },
    { name: 'description', label: 'Description', type: 'textarea', wide: true },
    fields.active,
  ],
  schema: z
    .object({
      code: fieldSchemas.code,
      name: fieldSchemas.localName(),
      departmentId: fieldSchemas.ref('department'),
      startDate: fieldSchemas.date('Start date'),
      endDate: fieldSchemas.optionalDate,
      description: fieldSchemas.optionalText(1000),
      active: fieldSchemas.active,
    })
    .refine((s) => !s.endDate || s.endDate >= s.startDate, {
      path: ['endDate'],
      message: 'End date must be on or after the start date',
    }),
  importMapping: {
    Code: 'code',
    ...nameImport,
    'Department code': 'departmentId',
    'Start date': 'startDate',
    'End date': 'endDate',
    Description: 'description',
    Active: 'active',
  },
})
