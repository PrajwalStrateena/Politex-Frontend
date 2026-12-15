import { Flag, ListTree, Radio, Workflow } from 'lucide-react'
import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

export const category = defineMaster({
  key: 'category',
  title: 'Complaint categories',
  description:
    'Categories and subcategories with names in English, Hindi and Marathi, keywords, default department, priority and SLA.',
  group: 'Complaints',
  icon: ListTree,
  hasHierarchy: true,
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    {
      key: 'parentName',
      header: 'Parent category',
      filter: { key: 'parentId', source: 'category', sourceFilters: { parentId: '' } },
    },
    { key: 'keywords', header: 'Keywords', type: 'tags', sortKey: false },
    {
      key: 'departmentName',
      header: 'Default department',
      filter: { key: 'departmentId', source: 'department' },
    },
    {
      key: 'priorityId',
      header: 'Default priority',
      type: 'priority',
      sortKey: 'priorityName',
      filter: { source: 'priority' },
    },
    { key: 'slaHours', header: 'SLA', type: 'hours' },
    columns.status,
  ],
  fields: [
    {
      name: 'parentId',
      label: 'Parent category',
      type: 'async-select',
      source: 'category',
      sourceFilters: { parentId: '' },
      help: 'Leave empty for a top-level category.',
    },
    fields.code,
    { ...fields.name(['hi', 'mr']), help: 'All three names are shown to citizens.' },
    {
      name: 'keywords',
      label: 'Keywords',
      type: 'tags',
      wide: true,
      help: 'Words that suggest this category, separated by commas. Any script.',
    },
    {
      name: 'departmentId',
      label: 'Default department',
      type: 'async-select',
      source: 'department',
      required: true,
    },
    {
      name: 'priorityId',
      label: 'Default priority',
      type: 'async-select',
      source: 'priority',
      required: true,
    },
    { name: 'slaHours', label: 'SLA (hours)', type: 'number', required: true },
    fields.active,
  ],
  schema: z.object({
    parentId: fieldSchemas.parentRef,
    code: fieldSchemas.code,
    name: fieldSchemas.localName(['hi', 'mr']),
    keywords: fieldSchemas.list,
    departmentId: fieldSchemas.ref('department'),
    priorityId: fieldSchemas.ref('priority'),
    slaHours: fieldSchemas.number('SLA hours', 1, 720),
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    'Parent code': 'parentId',
    ...nameImport,
    Keywords: 'keywords',
    'Department code': 'departmentId',
    'Priority code': 'priorityId',
    'SLA hours': 'slaHours',
    Active: 'active',
  },
})

export const priority = defineMaster({
  key: 'priority',
  title: 'Priorities',
  description: 'Complaint priorities and their default resolution time.',
  group: 'Complaints',
  icon: Flag,
  defaultSort: 'level',
  columns: [
    columns.name,
    columns.code,
    { key: 'level', header: 'Level', type: 'number' },
    { key: 'slaHours', header: 'Default SLA', type: 'hours' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.name(),
    { name: 'level', label: 'Level (1 = most urgent)', type: 'number', required: true },
    { name: 'slaHours', label: 'Default SLA (hours)', type: 'number', required: true },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    level: fieldSchemas.number('Level', 1, 9),
    slaHours: fieldSchemas.number('SLA hours', 1, 720),
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    ...nameImport,
    Level: 'level',
    'SLA hours': 'slaHours',
    Active: 'active',
  },
})

export const status = defineMaster({
  key: 'status',
  title: 'Complaint statuses',
  description: 'Workflow statuses. Managed by the system.',
  group: 'Complaints',
  icon: Workflow,
  readOnly: true,
  defaultSort: 'order',
  columns: [
    columns.name,
    columns.code,
    { key: 'order', header: 'Order', type: 'number' },
    { key: 'isFinal', header: 'Final', type: 'yesNo' },
    columns.status,
  ],
  fields: [],
  schema: z.object({}),
})

export const channel = defineMaster({
  key: 'channel',
  title: 'Channels',
  description: 'Where complaints come from. Managed by the system.',
  group: 'Complaints',
  icon: Radio,
  readOnly: true,
  defaultSort: 'name.en',
  columns: [columns.name, columns.code, columns.status],
  fields: [],
  schema: z.object({}),
})
