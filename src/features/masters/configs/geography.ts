import { z } from 'zod'
import { geoLevels } from '@/api/referenceApi'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

/** Levels from the database (dbo.geo_level), read when the screen draws */
const levelOptions = () => geoLevels().map((l) => ({ value: l.code, label: l.label }))

/** Decimal degrees inside India; empty means not placed yet */
const coordinate = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.coerce
      .number({ error: `${label} must be a number like 19.5712` })
      .min(min, `${label} must be at least ${min} (India)`)
      .max(max, `${label} must be at most ${max} (India)`)
      .optional(),
  )

export const geography = defineMaster({
  key: 'geography',
  title: 'Geography',
  description:
    'The constituency: its tehsils with their villages, and the Municipal Council. Gram Panchayats, ZP gats, prabhags and polling booths are added when the official lists are loaded.',
  screen: 'geography',
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    {
      key: 'level',
      header: 'Level',
      type: 'geoLevel',
      filter: {
        get options() {
          return levelOptions()
        },
      },
    },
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
      get options() {
        return levelOptions()
      },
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
    {
      name: 'latitude',
      label: 'Latitude',
      type: 'text',
      help: 'Puts the ward on the ward map, e.g. 19.5712 (decimal degrees).',
    },
    { name: 'longitude', label: 'Longitude', type: 'text', help: 'e.g. 74.2081' },
    fields.active,
  ],
  schema: z.object({
    parentId: fieldSchemas.parentRef,
    level: z
      .string({ error: 'Choose a level' })
      .refine((v) => geoLevels().some((l) => l.code === v), 'Choose a level'),
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    lgdCode: fieldSchemas.digits('LGD code'),
    censusCode: fieldSchemas.digits('Census code'),
    ecCode: fieldSchemas.optionalText(32),
    voterCount: fieldSchemas.optionalNumber('Voters', 0, 5000),
    latitude: coordinate('Latitude', 6, 37.5),
    longitude: coordinate('Longitude', 68, 97.5),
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
    Latitude: 'latitude',
    Longitude: 'longitude',
    Active: 'active',
  },
})
