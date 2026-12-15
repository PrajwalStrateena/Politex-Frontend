import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

export const department = defineMaster({
  key: 'department',
  title: 'Government offices',
  description:
    'Government offices in the constituency that grievances are forwarded to. Expand a row to see its officers.',
  defaultSort: 'name.en',
  detail: { master: 'officer', foreignKey: 'departmentId', title: 'Officers' },
  columns: [
    columns.name,
    columns.code,
    { key: 'headName', header: 'Head of department' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'E-mail' },
    { key: 'usageCount', header: 'Linked records', type: 'number' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.name(),
    { name: 'headName', label: 'Head of department', type: 'text', required: true },
    { name: 'phone', label: 'Phone', type: 'text' },
    { name: 'email', label: 'E-mail', type: 'text' },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    headName: fieldSchemas.text('Head of department'),
    phone: fieldSchemas.optionalText(20),
    email: fieldSchemas.email,
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    ...nameImport,
    'Head of department': 'headName',
    Phone: 'phone',
    'E-mail': 'email',
    Active: 'active',
  },
})
