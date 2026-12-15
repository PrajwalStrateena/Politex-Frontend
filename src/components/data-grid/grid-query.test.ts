import { DEFAULT_GRID_QUERY, parseGridQuery, writeGridQuery } from './grid-query'
import type { GridQuery } from './types'

const query: GridQuery = {
  page: 2,
  pageSize: 50,
  sort: [
    { id: 'name.en', desc: false },
    { id: 'code', desc: true },
  ],
  search: 'पुणे',
  filters: { active: 'true', district: ['Pune', 'Nashik'] },
}

describe('grid URL state', () => {
  it('round-trips a full query through search params', () => {
    const params = writeGridQuery(new URLSearchParams(), 'villages', query)
    expect(params.get('villages.page')).toBe('3')
    expect(params.get('villages.sort')).toBe('name.en,-code')
    expect(params.getAll('villages.f.district')).toEqual(['Pune', 'Nashik'])
    expect(parseGridQuery(params, 'villages')).toEqual(query)
  })

  it('keeps other params and other grids untouched', () => {
    const start = new URLSearchParams('tab=2&officers.q=patil&villages.q=old')
    const params = writeGridQuery(start, 'villages', { ...DEFAULT_GRID_QUERY, search: 'new' })
    expect(params.get('tab')).toBe('2')
    expect(params.get('officers.q')).toBe('patil')
    expect(params.get('villages.q')).toBe('new')
  })

  it('omits defaults so an untouched grid leaves the URL clean', () => {
    expect(writeGridQuery(new URLSearchParams(), 'g', DEFAULT_GRID_QUERY).toString()).toBe('')
  })

  it('uses defaults when the URL has no keys for the grid', () => {
    const defaults = { ...DEFAULT_GRID_QUERY, sort: [{ id: 'code', desc: false }] }
    expect(parseGridQuery(new URLSearchParams('other=1'), 'g', defaults)).toBe(defaults)
  })

  it('records a cleared default sort as sort=none', () => {
    const defaults = { ...DEFAULT_GRID_QUERY, sort: [{ id: 'code', desc: false }] }
    const params = writeGridQuery(new URLSearchParams(), 'g', DEFAULT_GRID_QUERY, defaults)
    expect(params.get('g.sort')).toBe('none')
    expect(parseGridQuery(params, 'g', defaults).sort).toEqual([])
  })

  it('ignores invalid page, size and sort values', () => {
    const params = new URLSearchParams('g.page=-4&g.size=7&g.sort=bad;id&g.f.x=')
    expect(parseGridQuery(params, 'g')).toEqual(DEFAULT_GRID_QUERY)
  })
})
