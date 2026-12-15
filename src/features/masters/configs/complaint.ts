import { z } from 'zod'
import { defineMaster } from '../types'
import { fieldSchemas } from './shared'

/** Complaints received by the MLA office. The ticket number is generated on save. */
export const complaint = defineMaster({
  key: 'complaint',
  title: 'Complaints',
  description:
    'Complaints received by the MLA office, with the department they go to and their priority.',
  defaultSort: '-updatedAt',
  columns: [
    { key: 'code', header: 'Ticket no.', type: 'code', card: 'title' },
    {
      key: 'categoryName',
      header: 'Category',
      filter: { key: 'categoryId', source: 'category' },
    },
    { key: 'description', header: 'Complaint', type: 'longText', sortKey: false },
    {
      key: 'departmentName',
      header: 'Department',
      filter: { key: 'departmentId', source: 'department' },
    },
    {
      key: 'priorityId',
      header: 'Priority',
      type: 'priority',
      sortKey: 'priorityName',
      filter: { source: 'priority' },
    },
    { key: 'updatedAt', header: 'Date', type: 'date' },
  ],
  fields: [
    {
      name: 'categoryId',
      label: 'Category',
      type: 'async-select',
      source: 'category',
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
      name: 'priorityId',
      label: 'Priority',
      type: 'async-select',
      source: 'priority',
      required: true,
    },
    {
      name: 'description',
      label: 'Complaint',
      type: 'textarea',
      required: true,
      wide: true,
      help: 'What the citizen reported, in their words: place, since when, any reference numbers.',
    },
  ],
  schema: z.object({
    categoryId: fieldSchemas.ref('category'),
    departmentId: fieldSchemas.ref('department'),
    priorityId: fieldSchemas.ref('priority'),
    description: fieldSchemas
      .text('Complaint', 2000)
      .refine((text) => text.length >= 10, 'Describe the complaint in at least 10 characters'),
  }),
  importMapping: {
    'Category code': 'categoryId',
    'Department code': 'departmentId',
    'Priority code': 'priorityId',
    Complaint: 'description',
  },
})
