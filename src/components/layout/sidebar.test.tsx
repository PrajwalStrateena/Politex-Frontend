import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { footerNavigation, mainNavigation } from '@/config/navigation'
import { Sidebar } from './sidebar'

function renderSidebar(props: { collapsed?: boolean } = {}) {
  return render(
    <MemoryRouter initialEntries={['/polls']}>
      <Sidebar
        sections={mainNavigation}
        footerItems={footerNavigation}
        brand="POLITEX"
        collapsedBrand="P"
        {...props}
      />
    </MemoryRouter>,
  )
}

describe('Sidebar', () => {
  it('renders every menu section and marks the current route active', () => {
    renderSidebar()
    for (const section of mainNavigation) {
      expect(screen.getByText(section.title)).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: /polls & surveys/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: /dashboard/i })).not.toHaveAttribute('aria-current')
  })

  it('keeps links accessible when collapsed to icons', () => {
    renderSidebar({ collapsed: true })
    expect(screen.queryByText('Intelligence')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /settings/i })).toBeInTheDocument()
    expect(screen.getByText('P')).toBeInTheDocument()
  })
})
