import { z } from 'zod'
import type { MasterColumn, MasterField } from '../types'

// ---------------------------------------------------------------------------
// Schema building blocks. They accept both form values and raw CSV strings.
// ---------------------------------------------------------------------------

const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v)
const emptyToNull = (v: unknown) => (v === undefined || v === '' ? null : v)
const splitList = (v: unknown) =>
  typeof v === 'string'
    ? v
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : v
const toBoolean = (v: unknown) =>
  typeof v === 'string' ? ['true', 'yes', 'y', '1', 'active'].includes(v.trim().toLowerCase()) : v

export const fieldSchemas = {
  code: z
    .string({ error: 'Code is required' })
    .trim()
    .min(2, 'Code needs at least 2 characters')
    .max(32, 'Code can have at most 32 characters')
    .regex(/^[A-Z0-9][A-Z0-9_/-]*$/, 'Use capital letters, digits, - _ or /'),

  text: (label: string, max = 120) =>
    z
      .string({ error: `${label} is required` })
      .trim()
      .min(1, `${label} is required`)
      .max(max, `${label} can have at most ${max} characters`),

  optionalText: (max = 500) =>
    z.preprocess(emptyToUndefined, z.string().trim().max(max).optional()),

  digits: (label: string) =>
    z.preprocess(
      emptyToUndefined,
      z
        .string()
        .regex(/^\d{1,12}$/, `${label} must be digits only`)
        .optional(),
    ),

  /** English required; listed local scripts required too */
  localName: (required: ('hi' | 'mr')[] = []) =>
    // A CSV row with every name column empty arrives as undefined: validate it as an empty name
    z.preprocess(
      (v) => v ?? {},
      z.object({
        en: z
          .string({ error: 'English name is required' })
          .trim()
          .min(2, 'English name is required'),
        hi: required.includes('hi')
          ? z.string({ error: 'Hindi name is required' }).trim().min(1, 'Hindi name is required')
          : z.preprocess(emptyToUndefined, z.string().trim().optional()),
        mr: required.includes('mr')
          ? z
              .string({ error: 'Marathi name is required' })
              .trim()
              .min(1, 'Marathi name is required')
          : z.preprocess(emptyToUndefined, z.string().trim().optional()),
      }),
    ),

  number: (label: string, min: number, max: number) =>
    z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: `${label} must be a number` })
        .int(`${label} must be a whole number`)
        .min(min, `${label} must be at least ${min}`)
        .max(max, `${label} must be at most ${max}`),
    ),

  optionalNumber: (label: string, min: number, max: number) =>
    z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: `${label} must be a number` })
        .int(`${label} must be a whole number`)
        .min(min, `${label} must be at least ${min}`)
        .max(max, `${label} must be at most ${max}`)
        .optional(),
    ),

  ref: (label: string) =>
    z
      .string({ error: `Choose a ${label}` })
      .trim()
      .min(1, `Choose a ${label}`),

  optionalRef: z.preprocess(emptyToUndefined, z.string().optional()),

  /** Optional parent; empty clears it */
  parentRef: z.preprocess(emptyToNull, z.string().nullable()),

  list: z.preprocess(splitList, z.array(z.string()).default([])),

  active: z.preprocess(toBoolean, z.boolean()).default(true),

  /** 10-digit mobile, or the masked value the API sends (******1234), which means "unchanged" */
  mobile: z
    .string({ error: 'Mobile number is required' })
    .trim()
    .regex(/^([6-9]\d{9}|\*{4,}\d{4})$/, 'Enter a 10-digit mobile number'),

  optionalMobile: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .regex(/^([6-9]\d{9}|\*{4,}\d{4})$/, 'Enter a 10-digit mobile number')
      .optional(),
  ),

  email: z.preprocess(emptyToUndefined, z.email('Enter a valid e-mail address').optional()),

  date: (label: string) =>
    z
      .string({ error: `${label} is required` })
      .regex(/^\d{4}-\d{2}-\d{2}$/, `${label}: use YYYY-MM-DD`),

  optionalDate: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
      .optional(),
  ),
}

// ---------------------------------------------------------------------------
// Columns and fields most masters share
// ---------------------------------------------------------------------------

export const columns = {
  name: { key: 'name', header: 'Name', type: 'localName', card: 'title' },
  plainName: { key: 'name', header: 'Name', card: 'title' },
  code: { key: 'code', header: 'Code', type: 'code', card: 'subtitle' },
  status: {
    key: 'active',
    header: 'Status',
    type: 'status',
    filter: {
      options: [
        { value: 'true', label: 'Active' },
        { value: 'false', label: 'Inactive' },
      ],
    },
  },
  updated: { key: 'updatedAt', header: 'Updated', type: 'date' },
} satisfies Record<string, MasterColumn>

export const fields = {
  code: {
    name: 'code',
    label: 'Code',
    type: 'text',
    required: true,
    readOnlyOnEdit: true,
    help: 'Capital letters and digits, e.g. DEP-WATER. Cannot be changed later.',
  },
  name: (locales: ('hi' | 'mr')[] = ['hi', 'mr']) =>
    ({
      name: 'name',
      label: 'Name',
      type: 'language-pair',
      locales,
      required: true,
      wide: true,
    }) as const,
  plainName: { name: 'name', label: 'Name', type: 'text', required: true },
  active: { name: 'active', label: 'Active', type: 'switch' },
} satisfies Record<string, MasterField | ((...args: never[]) => MasterField)>

/** CSV columns for a language-pair name */
export const nameImport = {
  'Name (English)': 'name.en',
  'Name (Hindi)': 'name.hi',
  'Name (Marathi)': 'name.mr',
}

/** Use the same text for an option's value and label */
export const toOptions = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }))
