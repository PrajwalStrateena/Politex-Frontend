import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, toOptions } from './shared'

const designations = [
  'Tahsildar',
  'Naib Tahsildar',
  'Talathi',
  'Block Development Officer',
  'Gram Sevak',
  'Chief Officer',
  'Executive Engineer',
  'Deputy Engineer',
  'Junior Engineer',
  'Medical Superintendent',
  'Taluka Agriculture Officer',
  'Supply Inspector',
  'Child Development Project Officer',
  'Sub-Divisional Police Officer',
]

export const officer = defineMaster({
  key: 'officer',
  title: 'Officers',
  description:
    'Government officers the MLA office follows up with, by department and the area they cover (Talathi saja, Gram Sevak GP, …).',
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
    { key: 'areaName', header: 'Jurisdiction' },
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
      name: 'areaId',
      label: 'Jurisdiction',
      type: 'async-select',
      source: 'geography',
      required: true,
      help: 'Whole constituency, a ZP gat, a Gram Panchayat, the Municipal Council…',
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
    areaId: fieldSchemas.ref('jurisdiction'),
    mobile: fieldSchemas.mobile,
    email: fieldSchemas.email,
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Name: 'name',
    Designation: 'designation',
    'Department code': 'departmentId',
    'Jurisdiction code': 'areaId',
    Mobile: 'mobile',
    'E-mail': 'email',
    Active: 'active',
  },
})
