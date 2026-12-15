import { z } from 'zod'
import { PERMISSIONS } from '@/api/mastersApi'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, toOptions } from './shared'

export const role = defineMaster({
  key: 'role',
  title: 'Roles',
  description: 'Roles and the permissions they grant.',
  defaultSort: 'name',
  columns: [
    columns.plainName,
    columns.code,
    { key: 'permissions', header: 'Permissions', type: 'tags', sortKey: false },
    { key: 'usageCount', header: 'Users', type: 'number' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    {
      name: 'permissions',
      label: 'Permissions',
      type: 'multi-select',
      options: toOptions(PERMISSIONS),
      wide: true,
    },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    permissions: fieldSchemas.list.pipe(z.array(z.enum(PERMISSIONS as [string, ...string[]]))),
    active: fieldSchemas.active,
  }),
  importMapping: { Code: 'code', Name: 'name', Permissions: 'permissions', Active: 'active' },
})
