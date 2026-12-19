import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoginPage } from '@/pages/login-page'
import { renderPage } from '@/test/render'
import {
  geoLevelChildren,
  geoLevelLabel,
  geoLevelParents,
  permissionCodes,
  referenceKeys,
} from './referenceApi'

describe('reference data from the database', () => {
  it('gives geography level names and which level sits under which', () => {
    expect(geoLevelLabel('gp')).toBe('Gram Panchayat')
    expect(geoLevelChildren('ulb')).toEqual(['prabhag'])
    expect(geoLevelParents('village')).toEqual(['tehsil', 'gp'])
    expect(permissionCodes()).toContain('users.manage')
  })

  it('shows the constituency on the sign-in page from the public profile, not from code', () => {
    renderPage(<LoginPage />, {
      data: [
        [['auth', 'me'], null],
        [
          referenceKeys.publicProfile,
          { acNumber: 999, name: 'Testpur', nameMr: 'टेस्टपूर', villages: 12 },
        ],
      ],
    })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Testpur')
    expect(screen.getByText(/Assembly constituency 999/)).toBeInTheDocument()
    expect(screen.getByText(/Testpur’s 12 villages/)).toBeInTheDocument()
  })
})
