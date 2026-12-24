import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mastersService } from '@/api/mastersApi'
import { useLanguageStore } from '@/lib/i18n'
import { term } from '@/lib/i18n/terms'
import { renderPage } from '@/test/render'
import { priority } from '../configs/priority'
import { MasterTable } from './master-table'

const rows = {
  items: [
    {
      id: 'HIGH',
      code: 'HIGH',
      name: { en: 'High', mr: 'उच्च', hi: 'उच्च' },
      level: 2,
      slaHours: 48,
      active: true,
    },
  ],
  page: 0,
  pageSize: 25,
  total: 1,
}

describe('Masters in Marathi and Hindi', () => {
  afterEach(() => useLanguageStore.setState({ byUser: {} }))

  it('shows the title, description, column headers and buttons in Marathi', async () => {
    vi.spyOn(mastersService, 'list').mockResolvedValue(rows as never)
    useLanguageStore.setState({ byUser: { MLA1: 'mr' } })
    renderPage(<MasterTable config={priority} />)

    expect(screen.getByRole('heading', { name: 'प्राधान्यक्रम' })).toBeInTheDocument()
    expect(screen.getByText('तक्रारींचे प्राधान्यक्रम आणि निवारणाची ठरावीक मुदत.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /जोडा/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /निर्यात/ })).toBeInTheDocument()
    expect((await screen.findAllByText('सक्रिय')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('नाव').length).toBeGreaterThan(0)
    expect(screen.queryByText('Priorities')).not.toBeInTheDocument()
  })

  it('stays in English for English, and keeps unknown text as it is', () => {
    expect(term('en', 'Priorities')).toBe('Priorities')
    expect(term('hi', 'Priorities')).toBe('प्राथमिकताएँ')
    expect(term('mr', 'Something new')).toBe('Something new')
  })
})
