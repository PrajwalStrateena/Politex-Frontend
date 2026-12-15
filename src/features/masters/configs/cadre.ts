import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, toOptions } from './shared'

const cadreDesignations = [
  'ZP gat pramukh',
  'PS gan pramukh',
  'Village pramukh',
  'Prabhag pramukh',
  'Booth pramukh',
  'Volunteer',
]

export const cadre = defineMaster({
  key: 'cadre',
  title: 'Cadre (karyakarta)',
  description:
    'Party workers in the constituency and the area each one looks after: ZP gat, PS gan, Gram Panchayat and polling booth.',
  defaultSort: 'name',
  columns: [
    columns.plainName,
    columns.code,
    {
      key: 'designation',
      header: 'Responsibility',
      filter: { options: toOptions(cadreDesignations) },
    },
    {
      key: 'zpGroupName',
      header: 'ZP gat',
      filter: { key: 'zpGroupId', source: 'geography', sourceFilters: { level: 'zp_group' } },
    },
    { key: 'gpName', header: 'Gram Panchayat' },
    { key: 'boothName', header: 'Booth' },
    { key: 'mobile', header: 'Mobile', type: 'masked', sortKey: false },
    { key: 'joinedOn', header: 'Joined', type: 'date' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    {
      name: 'designation',
      label: 'Responsibility',
      type: 'select',
      options: toOptions(cadreDesignations),
      required: true,
    },
    {
      name: 'area',
      label: 'Rural area',
      type: 'cascading-select',
      wide: true,
      help: 'Leave empty for town (Prabhag) workers.',
      levels: [
        {
          name: 'zpGroupId',
          label: 'ZP gat',
          source: 'geography',
          sourceFilters: { level: 'zp_group' },
        },
        {
          name: 'psGanId',
          label: 'PS gan',
          source: 'geography',
          sourceFilters: { level: 'ps_gan' },
          parentFilter: 'parentId',
        },
        {
          name: 'gpId',
          label: 'Gram Panchayat',
          source: 'geography',
          sourceFilters: { level: 'gp' },
          parentFilter: 'parentId',
        },
      ],
    },
    {
      name: 'boothId',
      label: 'Polling booth',
      type: 'async-select',
      source: 'geography',
      sourceFilters: { level: 'booth' },
    },
    { name: 'mobile', label: 'Mobile', type: 'text', required: true },
    { name: 'joinedOn', label: 'Joined on', type: 'date' },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    designation: fieldSchemas.ref('responsibility'),
    zpGroupId: fieldSchemas.optionalRef,
    psGanId: fieldSchemas.optionalRef,
    gpId: fieldSchemas.optionalRef,
    boothId: fieldSchemas.optionalRef,
    mobile: fieldSchemas.mobile,
    joinedOn: fieldSchemas.optionalDate,
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Name: 'name',
    Responsibility: 'designation',
    'ZP gat code': 'zpGroupId',
    'PS gan code': 'psGanId',
    'Gram Panchayat code': 'gpId',
    'Booth code': 'boothId',
    Mobile: 'mobile',
    'Joined on': 'joinedOn',
    Active: 'active',
  },
})
