import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fields, fieldSchemas } from './shared'

export const TEMPLATE_PLACEHOLDERS = [
  '{ticket_no}',
  '{citizen_name}',
  '{category}',
  '{department}',
  '{officer_name}',
  '{due_date}',
  '{status}',
  '{link}',
  '{mla_name}',
  '{office_phone}',
]

const templateChannels = [
  { value: 'SMS', label: 'SMS' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'EMAIL', label: 'E-mail' },
]

export const template = defineMaster({
  key: 'template',
  title: 'Message templates',
  description:
    'Messages from the MLA office to citizens and officers. Click a placeholder to insert it.',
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
