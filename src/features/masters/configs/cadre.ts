import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, toOptions } from './shared'

const cadreDesignations = ['Taluka coordinator', 'Ward president', 'Booth president', 'Volunteer']

export const cadre = defineMaster({
  key: 'cadre',
  title: 'Cadre members',
  description: 'Field cadre by district and taluka.',
  defaultSort: 'name',
  columns: [
    columns.plainName,
    columns.code,
    {
      key: 'designation',
      header: 'Designation',
      filter: { options: toOptions(cadreDesignations) },
    },
    {
      key: 'districtName',
      header: 'District',
      filter: { key: 'districtId', source: 'geography', sourceFilters: { level: 'district' } },
    },
    { key: 'talukaName', header: 'Taluka' },
    { key: 'mobile', header: 'Mobile', type: 'masked', sortKey: false },
    { key: 'joinedOn', header: 'Joined', type: 'date' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    {
      name: 'designation',
      label: 'Designation',
      type: 'select',
      options: toOptions(cadreDesignations),
      required: true,
    },
    {
      name: 'location',
      label: 'Location',
      type: 'cascading-select',
      wide: true,
      required: true,
      levels: [
        {
          name: 'districtId',
          label: 'District',
          source: 'geography',
          sourceFilters: { level: 'district' },
        },
        {
          name: 'talukaId',
          label: 'Taluka',
          source: 'geography',
          sourceFilters: { level: 'taluka' },
          parentFilter: 'parentId',
        },
      ],
    },
    { name: 'mobile', label: 'Mobile', type: 'text', required: true },
    { name: 'joinedOn', label: 'Joined on', type: 'date' },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    designation: fieldSchemas.ref('designation'),
    districtId: fieldSchemas.ref('district'),
    talukaId: fieldSchemas.ref('taluka'),
    mobile: fieldSchemas.mobile,
    joinedOn: fieldSchemas.optionalDate,
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Name: 'name',
    Designation: 'designation',
    'District code': 'districtId',
    'Taluka code': 'talukaId',
    Mobile: 'mobile',
    'Joined on': 'joinedOn',
    Active: 'active',
  },
})
