import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

/** Complaint types. Picking one on a complaint fills in its office and priority. */
export const category = defineMaster({
  key: 'category',
  title: 'Complaint categories',
  description:
    'Types of complaint. Each one sends the complaint to a default government office with a default priority.',
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    {
      key: 'departmentName',
      header: 'Default office',
      filter: { key: 'departmentId', source: 'department' },
    },
    {
      key: 'priorityId',
      header: 'Default priority',
      type: 'priority',
      sortKey: 'priorityName',
      filter: { source: 'priority' },
    },
    { key: 'keywords', header: 'Keywords', type: 'longText', sortKey: false },
    { key: 'usageCount', header: 'Complaints', type: 'number' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.name(),
    {
      name: 'departmentId',
      label: 'Default office',
      type: 'async-select',
      source: 'department',
      required: true,
    },
    {
      name: 'priorityId',
      label: 'Default priority',
      type: 'async-select',
      source: 'priority',
      required: true,
    },
    {
      name: 'keywords',
      label: 'Keywords',
      type: 'text',
      wide: true,
      help: 'Comma-separated words in English, Marathi or Hindi that suggest this category, e.g. water, पाणी, टँकर',
    },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    departmentId: fieldSchemas.ref('default office'),
    priorityId: fieldSchemas.ref('default priority'),
    keywords: fieldSchemas.optionalText(500),
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    ...nameImport,
    'Office code': 'departmentId',
    'Priority code': 'priorityId',
    Keywords: 'keywords',
    Active: 'active',
  },
})
