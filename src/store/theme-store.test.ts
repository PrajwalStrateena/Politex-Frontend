import { useThemeStore } from './theme-store'

describe('theme store', () => {
  it('toggles the dark class on <html>', () => {
    useThemeStore.getState().setTheme('light')
    expect(document.documentElement).not.toHaveClass('dark')

    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')

    useThemeStore.getState().toggleTheme()
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
