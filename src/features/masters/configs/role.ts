import { z } from 'zod'
import { permissionCodes } from '@/api/referenceApi'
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
      get options() {
        return toOptions(permissionCodes())
      },
      wide: true,
    },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    permissions: fieldSchemas.list.pipe(
      z
        .array(z.string())
        .refine((list) => list.every((p) => permissionCodes().includes(p)), 'Unknown permission'),
    ),
    active: fieldSchemas.active,
  }),
  importMapping: { Code: 'code', Name: 'name', Permissions: 'permissions', Active: 'active' },
})
