import { screen, waitFor, within } from '@testing-library/react'
import { ApiError } from '@/api/apiClient'
import { queryInMemory } from '@/lib/query-in-memory'
import { renderWithProviders } from '@/test/render-with-providers'
import { statusChip } from './cell-renderers'
import { DataGrid } from './data-grid'
import type { DataGridProps, GridColumn, GridQuery } from './types'

interface Village {
  id: string
  name: string
  taluka: string
  mobile: string
  active: boolean
}

const villages: Village[] = Array.from({ length: 30 }, (_, i) => ({
  id: `V${String(i + 1).padStart(2, '0')}`,
  name: `Village ${String(i + 1).padStart(2, '0')}`,
  taluka: i % 2 === 0 ? 'Haveli' : 'Mulshi',
  mobile: `98220132${String(i).padStart(2, '0')}`,
  active: i % 5 !== 0,
}))

const columns: GridColumn<Village>[] = [
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'taluka',
    header: 'Taluka',
    filter: {
      type: 'select',
      options: [
        { value: 'Haveli', label: 'Haveli' },
        { value: 'Mulshi', label: 'Mulshi' },
      ],
    },
  },
  { accessorKey: 'mobile', header: 'Mobile', sensitive: true },
  { accessorKey: 'active', header: 'Status', renderValue: statusChip((r) => r.active) },
]

function setup(props: Partial<DataGridProps<Village>> = {}, route = '/') {
  const fetcher = vi.fn(async (query: GridQuery) =>
    queryInMemory(villages, query, { searchFields: ['name', 'taluka'] }),
  )
  const utils = renderWithProviders(
    <DataGrid<Village>
      id="villages"
      label="Villages"
      columns={columns}
      fetcher={fetcher}
      queryKey={['villages']}
      rowId={(r) => r.id}
      rowLabel={(r) => r.name}
      savedViews={false}
      initialState={{ pageSize: 10 }}
      {...props}
    />,
    { route },
  )
  const search = () => new URLSearchParams(utils.router.state.location.search)
  return { ...utils, fetcher, search }
}

describe('DataGrid', () => {
  it('renders a server page and announces the result count', async () => {
    setup()
    expect(await screen.findByText('Village 01')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 30')).toHaveAttribute('aria-live', 'polite')
    expect(screen.queryByText('Village 11')).not.toBeInTheDocument()
  })

  it('reads its state from the URL so links are shareable', async () => {
    const { fetcher } = setup({}, '/?villages.page=2&villages.sort=-name&villages.f.taluka=Mulshi')
    expect(await screen.findByText('Showing 11–15 of 15')).toBeInTheDocument()
    expect(fetcher).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        sort: [{ id: 'name', desc: true }],
        filters: { taluka: 'Mulshi' },
      }),
    )
  })

  it('pushes page changes to the URL and Back restores them', async () => {
    const { user, router, search } = setup()
    await screen.findByText('Village 01')

    await user.click(screen.getByRole('button', { name: /next page/i }))
    expect(await screen.findByText('Village 11')).toBeInTheDocument()
    expect(search().get('villages.page')).toBe('2')

    await router.navigate(-1)
    expect(await screen.findByText('Village 01')).toBeInTheDocument()
    expect(search().get('villages.page')).toBeNull()
  })

  it('debounces search into the URL (replacing history) and resets to page 1', async () => {
    const { user, router, search } = setup({}, '/?villages.page=2')
    await screen.findByText('Showing 11–20 of 30')
    const before = router.state.historyAction

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'Village 2')
    await waitFor(() => expect(search().get('villages.q')).toBe('Village 2'))
    expect(search().get('villages.page')).toBeNull()
    expect(router.state.historyAction).toBe('REPLACE')
    expect(before).toBe('POP')
    expect(await screen.findByText('Showing 1–10 of 10')).toBeInTheDocument()
  })

  it('applies a filter from the Filters panel and can clear it', async () => {
    const { user, search } = setup()
    await screen.findByText('Village 01')

    await user.click(screen.getByRole('button', { name: 'Filters' }))
    const panel = await screen.findByRole('dialog', { name: 'Filters' })
    await user.selectOptions(within(panel).getByLabelText('Taluka'), 'Haveli')
    await user.click(within(panel).getByRole('button', { name: 'Close' }))

    expect(search().get('villages.f.taluka')).toBe('Haveli')
    expect(await screen.findByText('Showing 1–10 of 15')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove filter Taluka' }))
    expect(await screen.findByText('Showing 1–10 of 30')).toBeInTheDocument()
  })

  it('masks sensitive columns and reveals them only with permission', async () => {
    const { unmount } = setup()
    expect(await screen.findByText('••••••3200')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reveal mobile/i })).not.toBeInTheDocument()
    unmount()

    const { user } = setup({ permissions: { reveal: true } })
    await screen.findByText('Village 01')
    await user.click(screen.getAllByRole('button', { name: 'Reveal Mobile' })[0]!)
    expect(screen.getByText('9822013200')).toBeInTheDocument()
  })

  it('shows the bulk bar for selected rows and passes them to bulk actions', async () => {
    const onDeactivate = vi.fn()
    const { user } = setup({
      bulkActions: [{ key: 'off', label: 'Deactivate', onClick: onDeactivate }],
    })
    await screen.findByText('Village 01')

    await user.click(screen.getByRole('checkbox', { name: 'Select Village 01' }))
    await user.click(screen.getByRole('checkbox', { name: 'Select Village 02' }))
    const bar = screen.getByRole('region', { name: 'Bulk actions' })
    expect(within(bar).getByText('2 selected')).toBeInTheDocument()

    await user.click(within(bar).getByRole('button', { name: 'Deactivate' }))
    expect(onDeactivate).toHaveBeenCalledWith([villages[0], villages[1]])

    await user.click(within(bar).getByRole('button', { name: 'Clear selection' }))
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).not.toBeInTheDocument()
  })

  it('shows an empty state with its call to action', async () => {
    setup({
      fetcher: async () => ({ rows: [], total: 0 }),
      empty: { title: 'No villages yet', action: <button type="button">Add village</button> },
    })
    expect(await screen.findByText('No villages yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add village' })).toBeInTheDocument()
  })

  it('shows an error with Retry that refetches', async () => {
    let fail = true
    const fetcher = vi.fn(async (query: GridQuery) => {
      if (fail) throw new ApiError('Service unavailable', 503, 'DOWN')
      return queryInMemory(villages, query, { searchFields: ['name'] })
    })
    const { user } = setup({ fetcher })

    expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
    fail = false
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Village 01')).toBeInTheDocument()
  })

  it('opens a row on click', async () => {
    const onRowClick = vi.fn()
    const { user } = setup({ onRowClick })
    await user.click(await screen.findByText('Village 03'))
    expect(onRowClick).toHaveBeenCalledWith(villages[2])
  })
})
