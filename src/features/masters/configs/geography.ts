import { MapPinned } from 'lucide-react'
import { z } from 'zod'
import { GEO_LEVELS, type GeoLevel } from '@/api/mastersApi'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

const levels = Object.keys(GEO_LEVELS) as [GeoLevel, ...GeoLevel[]]
const levelOptions = levels.map((level) => ({ value: level, label: GEO_LEVELS[level].label }))

export const geography = defineMaster({
  key: 'geography',
  title: 'Geography',
  description:
    'State > District > Taluka > Gram Panchayat > Village, and the urban ULB > Prabhag > Ward > Booth hierarchy.',
  group: 'Geography',
  icon: MapPinned,
  screen: 'geography',
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    { key: 'level', header: 'Level', type: 'geoLevel', filter: { options: levelOptions } },
    { key: 'lgdCode', header: 'LGD code', type: 'code' },
    { key: 'censusCode', header: 'Census code', type: 'code' },
    { key: 'ecCode', header: 'EC code', type: 'code' },
    { key: 'childCount', header: 'Children', type: 'number' },
    columns.status,
  ],
  fields: [
    { name: 'parentId', label: 'Parent', type: 'hidden' },
    {
      name: 'level',
      label: 'Level',
      type: 'select',
      options: levelOptions,
      required: true,
      readOnlyOnEdit: true,
    },
    fields.code,
    fields.name(),
    { name: 'lgdCode', label: 'LGD code', type: 'text' },
    { name: 'censusCode', label: 'Census code', type: 'text' },
    {
      name: 'ecCode',
      label: 'EC code',
      type: 'text',
      help: 'Election Commission code, e.g. AC-187/PS-101',
    },
    fields.active,
  ],
  schema: z.object({
    parentId: fieldSchemas.parentRef,
    level: z.enum(levels, { error: 'Choose a level' }),
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    lgdCode: fieldSchemas.digits('LGD code'),
    censusCode: fieldSchemas.digits('Census code'),
    ecCode: fieldSchemas.optionalText(32),
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Level: 'level',
    'Parent code': 'parentId',
    ...nameImport,
    'LGD code': 'lgdCode',
    'Census code': 'censusCode',
    'EC code': 'ecCode',
    Active: 'active',
  },
})
