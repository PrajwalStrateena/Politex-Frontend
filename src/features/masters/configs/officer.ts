import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, toOptions } from './shared'

const designations = [
  'Executive Engineer',
  'Deputy Engineer',
  'Junior Engineer',
  'Medical Officer',
  'Section Officer',
  'Block Development Officer',
  'Tahsildar',
]

export const officer = defineMaster({
  key: 'officer',
  title: 'Officers',
  description: 'Officers who resolve complaints, by department and district.',
  defaultSort: 'name',
  columns: [
    columns.plainName,
    columns.code,
    { key: 'designation', header: 'Designation', filter: { options: toOptions(designations) } },
    {
      key: 'departmentName',
      header: 'Department',
      filter: { key: 'departmentId', source: 'department' },
    },
    {
      key: 'districtName',
      header: 'District',
      filter: { key: 'districtId', source: 'geography', sourceFilters: { level: 'district' } },
    },
    { key: 'mobile', header: 'Mobile', type: 'masked', sortKey: false },
    { key: 'email', header: 'E-mail' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    {
      name: 'designation',
      label: 'Designation',
      type: 'select',
      options: toOptions(designations),
      required: true,
    },
    {
      name: 'departmentId',
      label: 'Department',
      type: 'async-select',
      source: 'department',
      required: true,
    },
    {
      name: 'districtId',
      label: 'District',
      type: 'async-select',
      source: 'geography',
      sourceFilters: { level: 'district' },
      required: true,
    },
    { name: 'mobile', label: 'Mobile', type: 'text', required: true },
    { name: 'email', label: 'E-mail', type: 'text' },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    designation: fieldSchemas.ref('designation'),
    departmentId: fieldSchemas.ref('department'),
    districtId: fieldSchemas.ref('district'),
    mobile: fieldSchemas.mobile,
    email: fieldSchemas.email,
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Name: 'name',
    Designation: 'designation',
    'Department code': 'departmentId',
    'District code': 'districtId',
    Mobile: 'mobile',
    'E-mail': 'email',
    Active: 'active',
  },
})
