import { CalendarOff, Landmark, Languages, MessageSquareText } from 'lucide-react'
import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas, nameImport } from './shared'

export const language = defineMaster({
  key: 'language',
  title: 'Languages',
  description: 'Languages citizens can use. Managed by the system.',
  group: 'Reference',
  icon: Languages,
  readOnly: true,
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    { key: 'nativeName', header: 'Native name' },
    { key: 'script', header: 'Script' },
    columns.status,
  ],
  fields: [],
  schema: z.object({}),
})

export const scheme = defineMaster({
  key: 'scheme',
  title: 'Schemes',
  description: 'Government schemes complaints can be linked to.',
  group: 'Reference',
  icon: Landmark,
  defaultSort: 'name.en',
  columns: [
    columns.name,
    columns.code,
    {
      key: 'departmentName',
      header: 'Department',
      filter: { key: 'departmentId', source: 'department' },
    },
    { key: 'startDate', header: 'Start', type: 'date' },
    { key: 'endDate', header: 'End', type: 'date' },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.name(),
    {
      name: 'departmentId',
      label: 'Department',
      type: 'async-select',
      source: 'department',
      required: true,
    },
    { name: 'startDate', label: 'Start date', type: 'date', required: true },
    { name: 'endDate', label: 'End date', type: 'date', help: 'Leave empty if ongoing.' },
    { name: 'description', label: 'Description', type: 'textarea', wide: true },
    fields.active,
  ],
  schema: z
    .object({
      code: fieldSchemas.code,
      name: fieldSchemas.localName(),
      departmentId: fieldSchemas.ref('department'),
      startDate: fieldSchemas.date('Start date'),
      endDate: fieldSchemas.optionalDate,
      description: fieldSchemas.optionalText(1000),
      active: fieldSchemas.active,
    })
    .refine((s) => !s.endDate || s.endDate >= s.startDate, {
      path: ['endDate'],
      message: 'End date must be on or after the start date',
    }),
  importMapping: {
    Code: 'code',
    ...nameImport,
    'Department code': 'departmentId',
    'Start date': 'startDate',
    'End date': 'endDate',
    Description: 'description',
    Active: 'active',
  },
})

const holidayTypes = [
  { value: 'public', label: 'Public' },
  { value: 'optional', label: 'Optional' },
  { value: 'local', label: 'Local' },
]

export const holiday = defineMaster({
  key: 'holiday',
  title: 'Holidays',
  description: 'Days excluded from SLA calculations.',
  group: 'Reference',
  icon: CalendarOff,
  defaultSort: 'date',
  columns: [
    columns.plainName,
    columns.code,
    { key: 'date', header: 'Date', type: 'date' },
    { key: 'type', header: 'Type', filter: { options: holidayTypes } },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'type', label: 'Type', type: 'select', options: holidayTypes, required: true },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    date: fieldSchemas.date('Date'),
    type: z.enum(['public', 'optional', 'local'], { error: 'Choose public, optional or local' }),
    active: fieldSchemas.active,
  }),
  importMapping: { Code: 'code', Name: 'name', Date: 'date', Type: 'type', Active: 'active' },
})

export const TEMPLATE_PLACEHOLDERS = [
  '{ticket_no}',
  '{citizen_name}',
  '{category}',
  '{department}',
  '{officer_name}',
  '{due_date}',
  '{status}',
  '{link}',
]

const templateChannels = [
  { value: 'SMS', label: 'SMS' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'EMAIL', label: 'E-mail' },
]

export const template = defineMaster({
  key: 'template',
  title: 'Message templates',
  description: 'Messages sent to citizens and officers. Click a placeholder to insert it.',
  group: 'Reference',
  icon: MessageSquareText,
  defaultSort: 'name',
  columns: [
    columns.plainName,
    columns.code,
    { key: 'channel', header: 'Channel', filter: { options: templateChannels } },
    { key: 'languageName', header: 'Language', filter: { key: 'languageId', source: 'language' } },
    { key: 'body', header: 'Message', sortKey: false },
    columns.status,
  ],
  fields: [
    fields.code,
    fields.plainName,
    {
      name: 'channel',
      label: 'Channel',
      type: 'select',
      options: templateChannels,
      required: true,
    },
    {
      name: 'languageId',
      label: 'Language',
      type: 'async-select',
      source: 'language',
      required: true,
    },
    {
      name: 'body',
      label: 'Message',
      type: 'template',
      placeholders: TEMPLATE_PLACEHOLDERS,
      required: true,
      wide: true,
    },
    fields.active,
  ],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.text('Name'),
    channel: z.enum(['SMS', 'WHATSAPP', 'EMAIL'], { error: 'Choose a channel' }),
    languageId: fieldSchemas.ref('language'),
    body: fieldSchemas
      .text('Message', 1000)
      .refine(
        (body) => (body.match(/\{[^}]*\}/g) ?? []).every((p) => TEMPLATE_PLACEHOLDERS.includes(p)),
        { message: `Unknown placeholder. Use only ${TEMPLATE_PLACEHOLDERS.join(' ')}` },
      ),
    active: fieldSchemas.active,
  }),
  importMapping: {
    Code: 'code',
    Name: 'name',
    Channel: 'channel',
    'Language code': 'languageId',
    Message: 'body',
    Active: 'active',
  },
})
