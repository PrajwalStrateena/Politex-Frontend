import type { LucideIcon } from 'lucide-react'
import type { z } from 'zod'
import type { Option } from '@/api/mastersApi'

/** How a column renders its value */
export type CellType =
  | 'text'
  | 'code'
  | 'localName'
  | 'status'
  | 'priority'
  | 'date'
  | 'hours'
  | 'masked'
  | 'tags'
  | 'yesNo'
  | 'number'
  | 'geoLevel'

export type ColumnFilter =
  | { key?: string; options: Option[] }
  /** Options loaded from another master, e.g. { source: 'department' } */
  | { key?: string; source: string; sourceFilters?: Record<string, string> }

export interface MasterColumn {
  /** Field path to display, e.g. 'name' or 'departmentName' */
  key: string
  header: string
  type?: CellType
  /** Field to sort by (defaults to `key`, or `key.en` for names); false = not sortable */
  sortKey?: string | false
  /** Show a filter for this column; `filter.key` is the field filtered on (defaults to `key`) */
  filter?: ColumnFilter
  /** Role in the stacked-card layout on small screens (default 'meta') */
  card?: 'title' | 'subtitle' | 'meta' | 'hidden'
}

interface FieldBase {
  /** Field path in the record, e.g. 'slaHours' */
  name: string
  label: string
  required?: boolean
  help?: string
  /** Span both form columns */
  wide?: boolean
  /** Shown but not editable when editing an existing record (e.g. code) */
  readOnlyOnEdit?: boolean
}

export type MasterField = FieldBase &
  (
    | { type: 'text' | 'textarea' | 'number' | 'switch' | 'date' | 'tags' | 'hidden' }
    | { type: 'select' | 'multi-select'; options: Option[] }
    /** Options loaded from another master */
    | { type: 'async-select'; source: string; sourceFilters?: Record<string, string> }
    /** Dependent selects; each level filters by the previous level's value */
    | {
        type: 'cascading-select'
        levels: {
          name: string
          label: string
          source: string
          sourceFilters?: Record<string, string>
          /** Option field that must equal the previous level's value, e.g. 'parentId' */
          parentFilter?: string
        }[]
      }
    /** English plus local scripts: edits `${name}.en`, `${name}.hi`, `${name}.mr` */
    | { type: 'language-pair'; locales: ('hi' | 'mr')[] }
    /** Message body with insertable placeholder chips such as {ticket_no} */
    | { type: 'template'; placeholders: string[] }
  )

export interface MasterConfig {
  /** URL segment: /masters/:key, and the API resource name */
  key: string
  title: string
  description: string
  group: 'Geography' | 'Complaints' | 'Organisation' | 'Reference'
  icon: LucideIcon
  columns: MasterColumn[]
  fields: MasterField[]
  /** Validates the add/edit form and every imported CSV row */
  schema: z.ZodType
  /** Sort field, '-' prefix for descending */
  defaultSort: string
  /** System-managed: search, filter, sort and export only */
  readOnly?: boolean
  /** CSV header → field path; enables import and defines the template */
  importMapping?: Record<string, string>
  /** Records can have a parent in the same master (category > subcategory) */
  hasHierarchy?: boolean
  /** Expandable rows showing related records, e.g. a department's officers */
  detail?: { master: string; foreignKey: string; title: string }
  /** Custom screen instead of the standard grid */
  screen?: 'geography'
}

/** Declare a master. Register it in configs/index.ts and it gets a route and a menu entry. */
export function defineMaster(config: MasterConfig): MasterConfig {
  return config
}
