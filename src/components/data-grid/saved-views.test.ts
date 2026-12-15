import { localViewStore } from './saved-views'
import type { SavedView } from './types'

const view = (id: string, name: string): SavedView => ({
  id,
  name,
  createdAt: '2026-12-01T00:00:00.000Z',
  query: { pageSize: 25, sort: [], search: '', filters: { active: 'true' } },
  layout: { density: 'compact' },
})

describe('localViewStore', () => {
  beforeEach(() => localStorage.clear())

  it('saves, lists (sorted by name) and removes views per grid', () => {
    localViewStore.save('villages', view('1', 'Pune only'))
    localViewStore.save('villages', view('2', 'Inactive'))
    localViewStore.save('officers', view('3', 'Mine'))

    expect(localViewStore.list('villages').map((v) => v.name)).toEqual(['Inactive', 'Pune only'])
    localViewStore.remove('villages', '2')
    expect(localViewStore.list('villages').map((v) => v.id)).toEqual(['1'])
    expect(localViewStore.list('officers')).toHaveLength(1)
  })

  it('overwrites a view with the same name', () => {
    localViewStore.save('g', view('1', 'Weekly'))
    localViewStore.save('g', view('2', 'weekly'))
    expect(localViewStore.list('g').map((v) => v.id)).toEqual(['2'])
  })

  it('survives corrupt storage', () => {
    localStorage.setItem('grid-views:g', '{not json')
    expect(localViewStore.list('g')).toEqual([])
  })
})
