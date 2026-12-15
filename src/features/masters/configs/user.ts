import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas } from './shared'

export const user = defineMaster({
  key: 'user',
  title: 'Users',
  description: 'People who sign in to the system and their role.',
  defaultSort: 'name',
  columns: [
    columns.plainName,
    columns.code,
    { key: 'email', header: 'E-mail' },
    { key: 'mobile', header: 'Mobile', type: 'masked', sortKey: false },
    { key: 'roleName', header: 'Role', filter: { key: 'roleId', source: 'role' } },
    {
      key: 'departmentName',
      header: 'Department',
      filter: { key: 'departmentId', source: 'department' },
    },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    { name: 'email', label: 'E-mail', type: 'text', required: true },
    { name: 'mobile', label: 'Mobile', type: 'text', required: true },
    { name: 'roleId', label: 'Role', type: 'async-select', source: 'role', required: true },
    {
      name: 'departmentId',
      label: 'Department',
      type: 'async-select',
      source: 'department',
      help: 'Only for department users.',
    },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    email: z.email('Enter a valid e-mail address'),
    mobile: fieldSchemas.mobile,
    roleId: fieldSchemas.ref('role'),
    departmentId: fieldSchemas.optionalRef,
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Name: 'name',
    'E-mail': 'email',
    Mobile: 'mobile',
    'Role code': 'roleId',
    'Department code': 'departmentId',
    Active: 'active',
  },
})
