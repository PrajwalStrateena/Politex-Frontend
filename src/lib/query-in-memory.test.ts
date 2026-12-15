import { queryInMemory, type InMemoryQuery } from './query-in-memory'

interface Row {
  id: number
  name: { en: string }
  district: string
  active: boolean
  tags: string[]
}

const rows: Row[] = [
  { id: 1, name: { en: 'Village 10' }, district: 'Pune', active: true, tags: ['a'] },
  { id: 2, name: { en: 'Village 2' }, district: 'Nashik', active: false, tags: ['b'] },
  { id: 3, name: { en: 'Ambegaon' }, district: 'Pune', active: true, tags: ['a', 'b'] },
]

const base: InMemoryQuery = { page: 0, pageSize: 10, sort: [], search: '', filters: {} }
const opts = { searchFields: ['name.en', 'district'] }

describe('queryInMemory', () => {
  it('searches nested fields case-insensitively', () => {
    expect(queryInMemory(rows, { ...base, search: 'NASH' }, opts).rows.map((r) => r.id)).toEqual([
      2,
    ])
  })

  it('filters by exact value, booleans and "any of" arrays', () => {
    expect(queryInMemory(rows, { ...base, filters: { active: 'true' } }, opts).total).toBe(2)
    expect(
      queryInMemory(rows, { ...base, filters: { district: ['Nashik', 'Pune'] } }, opts).total,
    ).toBe(3)
    expect(queryInMemory(rows, { ...base, filters: { tags: 'b' } }, opts).total).toBe(2)
  })

  it('sorts naturally and paginates', () => {
    const sorted = queryInMemory(rows, { ...base, sort: [{ id: 'name.en', desc: false }] }, opts)
    expect(sorted.rows.map((r) => r.name.en)).toEqual(['Ambegaon', 'Village 2', 'Village 10'])

    const page2 = queryInMemory(
      rows,
      { ...base, pageSize: 2, page: 1, sort: [{ id: 'id', desc: true }] },
      opts,
    )
    expect(page2).toEqual({ rows: [rows[0]], total: 3 })
  })
})
