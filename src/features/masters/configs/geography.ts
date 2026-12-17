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
    'The constituency: Sangamner tehsil and part of Rahata tehsil with their villages, and Sangamner Municipal Council. Gram Panchayats, ZP gats, prabhags and polling booths are added when the official lists are loaded.',
  screen: 'geography',
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    { key: 'level', header: 'Level', type: 'geoLevel', filter: { options: levelOptions } },
    { key: 'lgdCode', header: 'LGD code', type: 'code' },
    { key: 'censusCode', header: 'Census code', type: 'code' },
    { key: 'ecCode', header: 'EC code', type: 'code' },
    { key: 'voterCount', header: 'Voters', type: 'number' },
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
      help: 'Election Commission part number for booths, e.g. AC-217/PS-001',
    },
    {
      name: 'voterCount',
      label: 'Voters on roll',
      type: 'number',
      help: 'Polling booths only; other levels add up their booths.',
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
    voterCount: fieldSchemas.optionalNumber('Voters', 0, 5000),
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
    Voters: 'voterCount',
    Active: 'active',
  },
})
