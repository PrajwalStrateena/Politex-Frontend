import { ApiError } from '@/api/apiClient'
import type { GridColumn, GridQuery, GridResult, Priority } from '@/components/data-grid'
import { dateCell, priorityChip, slaCell, statusChip } from '@/components/data-grid'
import { queryInMemory } from '@/lib/query-in-memory'

/** Sample data for the /styleguide/grid page (dev only). */

export interface DemoOfficer {
  id: string
  code: string
  name: string
  nameMr: string
  mobile: string
  department: string
  active: boolean
  priority: Priority
  slaHours: number
  updatedAt: string
}

const departments = ['Water Supply', 'Roads', 'Health', 'Sanitation', 'Revenue', 'Electricity']
const firstNames = [
  'Anita',
  'Rahul',
  'Sunita',
  'Vikas',
  'Priya',
  'Sanjay',
  'Meera',
  'Arjun',
  'Kavita',
]
const lastNames = ['Patil', 'Deshmukh', 'Kulkarni', 'Jadhav', 'Shinde', 'Pawar', 'Gaikwad']
const marathiNames = [
  'अनिता पाटील',
  'राहुल देशमुख',
  'सुनीता कुलकर्णी',
  // Deliberately long: checks wrapping and truncation with Devanagari
  'ग्रामीण पाणीपुरवठा व स्वच्छता विभागाचे सहायक कार्यकारी अभियंता विकास जाधव',
  'प्रिया शिंदे',
]
const priorities: Priority[] = ['low', 'medium', 'high', 'critical']

export const demoOfficers: DemoOfficer[] = Array.from({ length: 57 }, (_, i) => ({
  id: `OFF-${String(i + 1).padStart(3, '0')}`,
  code: `OFF-${String(i + 1).padStart(3, '0')}`,
  name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
  nameMr: marathiNames[i % marathiNames.length]!,
  mobile: `98${String(22013210 + i * 7919).padStart(8, '0')}`,
  department: departments[i % departments.length]!,
  active: i % 7 !== 3,
  priority: priorities[i % priorities.length]!,
  slaHours: [24, 48, 72, 120][i % 4]!,
  updatedAt: new Date(Date.UTC(2026, 10, 1 + (i % 28), 9 + (i % 8))).toISOString(),
}))

export const demoColumns: GridColumn<DemoOfficer>[] = [
  { accessorKey: 'code', header: 'Code', size: 110, card: 'subtitle' },
  { accessorKey: 'name', header: 'Name', card: 'title' },
  { accessorKey: 'nameMr', header: 'Name (Marathi)', size: 260 },
  { accessorKey: 'mobile', header: 'Mobile', sensitive: true, enableSorting: false },
  {
    accessorKey: 'department',
    header: 'Department',
    filter: { type: 'select', options: departments.map((d) => ({ value: d, label: d })) },
  },
  {
    accessorKey: 'priority',
    header: 'Priority',
    card: 'badge',
    renderValue: priorityChip((r) => r.priority),
    filter: {
      type: 'multi-select',
      options: priorities.map((p) => ({ value: p, label: p[0]!.toUpperCase() + p.slice(1) })),
    },
  },
  { accessorKey: 'slaHours', header: 'SLA', renderValue: slaCell((r) => ({ hours: r.slaHours })) },
  {
    accessorKey: 'active',
    header: 'Status',
    card: 'badge',
    renderValue: statusChip((r) => r.active),
    exportValue: (r) => (r.active ? 'Active' : 'Inactive'),
    filter: { type: 'boolean', trueLabel: 'Active', falseLabel: 'Inactive' },
  },
  { accessorKey: 'updatedAt', header: 'Updated', renderValue: dateCell((r) => r.updatedAt) },
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Simulated server: 300 ms latency, optional failure */
export function createDemoFetcher(shouldFail: () => boolean) {
  return async (query: GridQuery): Promise<GridResult<DemoOfficer>> => {
    await wait(300)
    if (shouldFail())
      throw new ApiError('Service unavailable (simulated failure)', 503, 'SIMULATED')
    return queryInMemory(demoOfficers, query, {
      searchFields: ['code', 'name', 'nameMr', 'department'],
    })
  }
}

export const neverResolves = () => new Promise<GridResult<DemoOfficer>>(() => {})
export const emptyFetcher = async (): Promise<GridResult<DemoOfficer>> => ({ rows: [], total: 0 })
export const failingFetcher = async (): Promise<GridResult<DemoOfficer>> => {
  await wait(300)
  throw new ApiError('Service unavailable (simulated failure)', 503, 'SIMULATED')
}
