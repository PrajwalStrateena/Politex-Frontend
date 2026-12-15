import { readPath } from '@/lib/utils'
import { ApiError } from './apiClient'
import type { GeoNode, LocalName, MasterInput, MasterRecord, MastersService } from './mastersApi'
import { createSeed, GEO_LEVELS } from './mastersSeed'

/**
 * In-memory implementation of MastersService. Behaves like the REST API:
 * 300 ms latency, server-side search / filter / sort / paginate, the same
 * ApiError shapes. Data resets on page reload.
 *
 * Simulate failures from the browser console:
 *   localStorage.setItem('mock-api-fail', '1')   // every call fails
 *   localStorage.removeItem('mock-api-fail')
 */

const LATENCY_MS = 300
const FAIL_KEY = 'mock-api-fail'

/** Fields that point at another master. The mock adds a readable `…Name` next to each. */
const REFERENCES: Record<string, string> = {
  departmentId: 'department',
  priorityId: 'priority',
  roleId: 'role',
  languageId: 'language',
  areaId: 'geography',
  zpGroupId: 'geography',
  psGanId: 'geography',
  gpId: 'geography',
  boothId: 'geography',
}

const db = createSeed()
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

async function respond<T>(work: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, LATENCY_MS))
  let fail = false
  try {
    fail = localStorage.getItem(FAIL_KEY) === '1'
  } catch {
    // storage blocked — never fail
  }
  if (fail) throw new ApiError('The server is unavailable (simulated).', 503, 'SIMULATED')
  // Return copies so callers can't mutate the "database"
  return structuredClone(work())
}

function table(key: string) {
  const rows = db[key]
  if (!rows) throw new ApiError(`Unknown master "${key}"`, 404, 'NOT_FOUND')
  return rows
}

function find(key: string, id: string) {
  const row = table(key).find((r) => r.id === id)
  if (!row) throw new ApiError(`${key} "${id}" not found`, 404, 'NOT_FOUND')
  return row
}

function displayName(row: MasterRecord | undefined) {
  if (!row) return undefined
  return typeof row.name === 'string'
    ? row.name
    : ((row.name as LocalName | undefined)?.en ?? row.code)
}

function usageOf(key: string, id: string) {
  let count = 0
  for (const [otherKey, rows] of Object.entries(db)) {
    for (const row of rows) {
      if (otherKey === key && row.parentId === id) count++
      for (const [field, target] of Object.entries(REFERENCES)) {
        if (target === key && row[field] === id) count++
      }
    }
  }
  return count
}

/** Booth electors, or the total of every booth below a place */
function votersUnder(row: MasterRecord): number {
  if (row.level === 'booth') return Number(row.voterCount ?? 0)
  return table('geography')
    .filter((r) => r.parentId === row.id)
    .reduce((sum, child) => sum + votersUnder(child), 0)
}

/** Record as the API returns it: with usage, reference names and child counts */
function present(key: string, row: MasterRecord): MasterRecord {
  const out: MasterRecord = { ...row, usageCount: usageOf(key, row.id) }
  for (const [field, target] of Object.entries(REFERENCES)) {
    const value = row[field]
    if (typeof value === 'string' && value) {
      out[field.replace(/Id$/, 'Name')] = displayName(db[target]?.find((r) => r.id === value))
    }
  }
  if (typeof row.parentId === 'string') {
    out.parentName = displayName(table(key).find((r) => r.id === row.parentId))
  }
  if (key === 'geography') {
    out.childCount = table(key).filter((r) => r.parentId === row.id).length
    out.voterCount = votersUnder(row)
  }
  return out
}

function searchableText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(searchableText).join(' ')
  if (value && typeof value === 'object') return Object.values(value).map(searchableText).join(' ')
  return ''
}

function matches(value: unknown, wanted: string) {
  if (Array.isArray(value)) return value.map(String).includes(wanted)
  if (value === null || value === undefined) return wanted === ''
  return String(value) === wanted
}

function compare(a: unknown, b: unknown) {
  if (a === b) return 0
  if (a === undefined || a === null || a === '') return 1
  if (b === undefined || b === null || b === '') return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return collator.compare(String(a), String(b))
}

// ---- validation shared by create / update / import -------------------------

function checkReferences(key: string, input: MasterInput, id?: string) {
  for (const [field, target] of Object.entries(REFERENCES)) {
    const value = input[field]
    if (typeof value === 'string' && value && !db[target]?.some((r) => r.id === value)) {
      throw new ApiError(`Unknown ${target} "${value}"`, 422, 'INVALID_REFERENCE')
    }
  }
  const parentId = input.parentId
  if (typeof parentId !== 'string' || !parentId) return
  if (parentId === id)
    throw new ApiError('A record cannot be its own parent', 422, 'INVALID_PARENT')
  const parent = table(key).find((r) => r.id === parentId)
  if (!parent) throw new ApiError(`Unknown parent "${parentId}"`, 422, 'INVALID_REFERENCE')

  if (key === 'geography') {
    const level = input.level as GeoNode['level']
    const allowed = GEO_LEVELS[parent.level as GeoNode['level']].children
    if (!allowed.includes(level)) {
      throw new ApiError(
        `${GEO_LEVELS[level]?.label ?? level} cannot be placed under ${GEO_LEVELS[parent.level as GeoNode['level']].label}`,
        422,
        'INVALID_PARENT',
      )
    }
  } else if (parent.parentId) {
    throw new ApiError(
      'Only two levels are allowed (category > subcategory)',
      422,
      'INVALID_PARENT',
    )
  }
}

function createRow(key: string, input: MasterInput) {
  const code = String(input.code ?? '').trim()
  if (!code) throw new ApiError('Code is required', 422, 'VALIDATION')
  if (table(key).some((r) => r.code.toLowerCase() === code.toLowerCase())) {
    throw new ApiError(`Code "${code}" already exists`, 409, 'DUPLICATE_CODE')
  }
  checkReferences(key, input)
  const row: MasterRecord = {
    ...input,
    id: code,
    code,
    active: input.active === undefined ? true : Boolean(input.active),
    usageCount: 0,
    updatedAt: new Date().toISOString(),
  }
  table(key).push(row)
  return row
}

function updateRow(key: string, id: string, input: MasterInput) {
  const row = find(key, id)
  checkReferences(key, { ...row, ...input }, id)
  const { id: _id, code: _code, usageCount: _usage, ...changes } = input
  void [_id, _code, _usage]
  Object.assign(row, changes, { updatedAt: new Date().toISOString() })
  return row
}

function setActive(key: string, id: string, active: boolean) {
  const row = find(key, id)
  row.active = active
  row.updatedAt = new Date().toISOString()
  return present(key, row)
}

function pathOf(id: string) {
  const path: MasterRecord[] = []
  for (let row = table('geography').find((r) => r.id === id); row;) {
    path.unshift(row)
    const parentId = row.parentId
    row = parentId ? table('geography').find((r) => r.id === parentId) : undefined
  }
  return path
}

const byName = (a: MasterRecord, b: MasterRecord) =>
  collator.compare(displayName(a) ?? '', displayName(b) ?? '')

export const mastersMock: MastersService = {
  list: (key, { page, pageSize, sort, search, filters = {} }) =>
    respond(() => {
      const needle = search?.trim().toLocaleLowerCase() ?? ''
      let rows = table(key)
        .filter((row) => !needle || searchableText(row).toLocaleLowerCase().includes(needle))
        .filter((row) =>
          Object.entries(filters).every(([field, wanted]) => matches(readPath(row, field), wanted)),
        )
        .map((row) => present(key, row))

      if (sort) {
        const desc = sort.startsWith('-')
        const field = desc ? sort.slice(1) : sort
        rows = rows.sort((a, b) => {
          const diff = compare(readPath(a, field), readPath(b, field))
          return desc ? -diff : diff
        })
      }
      const start = page * pageSize
      return { items: rows.slice(start, start + pageSize), page, pageSize, total: rows.length }
    }),

  get: (key, id) => respond(() => present(key, find(key, id))),
  create: (key, input) => respond(() => present(key, createRow(key, input))),
  update: (key, id, input) => respond(() => present(key, updateRow(key, id, input))),
  deactivate: (key, id) => respond(() => setActive(key, id, false)),
  activate: (key, id) => respond(() => setActive(key, id, true)),

  remove: (key, id) =>
    respond(() => {
      find(key, id)
      const usage = usageOf(key, id)
      if (usage > 0) {
        throw new ApiError(
          `Used by ${usage} other record${usage === 1 ? '' : 's'} — deactivate it instead.`,
          409,
          'IN_USE',
        )
      }
      db[key] = table(key).filter((r) => r.id !== id)
    }),

  importCsv: (key, rows) =>
    respond(() => {
      const result = { created: 0, updated: 0, failed: [] as { line: number; reason: string }[] }
      for (const { line, data } of rows) {
        try {
          const code = String(data.code ?? '')
          const existing = table(key).find((r) => r.code.toLowerCase() === code.toLowerCase())
          if (existing) {
            updateRow(key, existing.id, data)
            result.updated++
          } else {
            createRow(key, data)
            result.created++
          }
        } catch (error) {
          result.failed.push({ line, reason: error instanceof Error ? error.message : 'Failed' })
        }
      }
      return result
    }),

  options: (key, { filters = {} } = {}) =>
    respond(() =>
      table(key)
        .filter((row) => row.active)
        .filter((row) =>
          Object.entries(filters).every(([field, wanted]) => matches(readPath(row, field), wanted)),
        )
        .sort(byName)
        .map((row) => ({ value: row.id, label: displayName(row) ?? row.id })),
    ),

  geoChildren: (parentId) =>
    respond(
      () =>
        table('geography')
          .filter((r) => (r.parentId ?? null) === parentId)
          .sort(byName)
          .map((r) => present('geography', r)) as GeoNode[],
    ),

  geoPath: (id) => respond(() => pathOf(id).map((r) => present('geography', r)) as GeoNode[]),

  geoSearch: (query) =>
    respond(() => {
      const needle = query.trim().toLocaleLowerCase()
      return table('geography')
        .filter((r) => searchableText([r.code, r.name]).toLocaleLowerCase().includes(needle))
        .sort(byName)
        .slice(0, 30)
        .map((r) => ({
          ...(present('geography', r) as GeoNode),
          path: pathOf(r.id)
            .slice(0, -1)
            .map((p) => displayName(p))
            .join(' › '),
        }))
    }),

  geoMove: (id, parentId) =>
    respond(() => {
      const row = find('geography', id)
      checkReferences('geography', { ...row, parentId }, id)
      row.parentId = parentId
      row.updatedAt = new Date().toISOString()
      return present('geography', row) as GeoNode
    }),
}
