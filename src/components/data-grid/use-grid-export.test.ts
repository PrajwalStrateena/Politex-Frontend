import { parseCsv } from '@/lib/csv'
import { queryInMemory } from '@/lib/query-in-memory'
import { DEFAULT_GRID_QUERY } from './grid-query'
import type { GridColumn, GridQuery } from './types'
import { buildExportCsv } from './use-grid-export'

interface Row {
  id: string
  name: string
  mobile: string
  active: boolean
}

const data: Row[] = Array.from({ length: 1203 }, (_, i) => ({
  id: String(i),
  name: `Officer ${i}`,
  mobile: `98220${String(i).padStart(5, '0')}`,
  active: i % 2 === 0,
}))

const columns: GridColumn<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'mobile', header: 'Mobile', sensitive: true },
  {
    accessorKey: 'active',
    header: 'Status',
    exportValue: (r) => (r.active ? 'Active' : 'Inactive'),
  },
]

describe('buildExportCsv', () => {
  const fetcher = vi.fn(async (q: GridQuery) => queryInMemory(data, q, { searchFields: ['name'] }))

  it('exports every page matching the current filters, not just the visible page', async () => {
    const query = { ...DEFAULT_GRID_QUERY, page: 3, filters: { active: 'true' } }
    const { csv, count } = await buildExportCsv({ fetcher, columns, query, canReveal: true })

    expect(count).toBe(602)
    expect(fetcher).toHaveBeenCalledTimes(2) // 500-row chunks
    const [header, first] = parseCsv(csv)
    expect(header?.cells).toEqual(['Name', 'Mobile', 'Status'])
    expect(first?.cells).toEqual(['Officer 0', '9822000000', 'Active'])
  })

  it('keeps sensitive columns masked without reveal permission', async () => {
    const query = { ...DEFAULT_GRID_QUERY, search: 'Officer 1202' }
    const { csv } = await buildExportCsv({ fetcher, columns, query, canReveal: false })
    expect(parseCsv(csv)[1]?.cells[1]).toBe('••••••1202')
  })
})
