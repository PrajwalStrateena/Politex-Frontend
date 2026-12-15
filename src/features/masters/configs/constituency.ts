import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fieldSchemas } from './shared'

/** The customer's constituency: exactly one record per installation (one MLA per deployment). */
export const constituency = defineMaster({
  key: 'constituency',
  title: 'Constituency profile',
  description:
    'The assembly constituency this installation serves, its MLA and the MLA office contact used in messages.',
  singleton: true,
  defaultSort: 'code',
  columns: [
    columns.name,
    columns.code,
    { key: 'acNumber', header: 'AC no.', type: 'number' },
    { key: 'district', header: 'District' },
    { key: 'lokSabha', header: 'Lok Sabha' },
    { key: 'reservation', header: 'Reservation' },
    { key: 'mlaName', header: 'MLA' },
    { key: 'officePhone', header: 'Office phone' },
    { key: 'officeAddress', header: 'Office address' },
  ],
  fields: [
    { name: 'code', label: 'EC code', type: 'text', required: true, readOnlyOnEdit: true },
    { name: 'acNumber', label: 'AC number', type: 'number', required: true },
    {
      name: 'name',
      label: 'Constituency',
      type: 'language-pair',
      locales: ['hi', 'mr'],
      required: true,
      wide: true,
    },
    { name: 'district', label: 'District', type: 'text', required: true },
    { name: 'lokSabha', label: 'Lok Sabha constituency', type: 'text', required: true },
    { name: 'state', label: 'State', type: 'text', required: true },
    {
      name: 'reservation',
      label: 'Reservation',
      type: 'select',
      required: true,
      options: [
        { value: 'General', label: 'General' },
        { value: 'SC', label: 'SC' },
        { value: 'ST', label: 'ST' },
      ],
    },
    {
      name: 'mlaName',
      label: 'MLA name',
      type: 'text',
      required: true,
      help: 'Used as {mla_name} in message templates.',
    },
    {
      name: 'officePhone',
      label: 'MLA office phone',
      type: 'text',
      required: true,
      help: 'Used as {office_phone} in message templates.',
    },
    { name: 'officeAddress', label: 'MLA office address', type: 'textarea', wide: true },
  ],
  schema: z.object({
    code: fieldSchemas.code,
    acNumber: fieldSchemas.number('AC number', 1, 400),
    name: fieldSchemas.localName(),
    district: fieldSchemas.text('District'),
    lokSabha: fieldSchemas.text('Lok Sabha constituency'),
    state: fieldSchemas.text('State'),
    reservation: z.enum(['General', 'SC', 'ST'], { error: 'Choose General, SC or ST' }),
    mlaName: fieldSchemas.text('MLA name'),
    officePhone: fieldSchemas.text('Office phone', 20),
    officeAddress: fieldSchemas.optionalText(300),
  }),
})
