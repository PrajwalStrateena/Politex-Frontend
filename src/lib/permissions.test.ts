import { can } from './permissions'

describe('can', () => {
  it('lets admins do everything', () => {
    expect(can('admin', 'pii.reveal')).toBe(true)
    expect(can('admin', 'masters.department.delete')).toBe(true)
  })

  it('matches single-segment wildcards for operators', () => {
    expect(can('operator', 'masters.department.update')).toBe(true)
    expect(can('operator', 'masters.department.delete')).toBe(false)
    expect(can('operator', 'pii.reveal')).toBe(false)
  })

  it('limits viewers to view and export, and treats no permission as allowed', () => {
    expect(can('viewer', 'masters.village.export')).toBe(true)
    expect(can('viewer', 'masters.village.create')).toBe(false)
    expect(can('viewer', undefined)).toBe(true)
  })
})
