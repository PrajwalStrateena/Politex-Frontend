import { createTheme, type PaletteOptions } from '@mui/material/styles'
import { toMuiColor } from '@/lib/color'
import type { Theme as ThemeMode } from '@/store/theme-store'

/**
 * MUI theme derived from the tokens in index.css — no colour values live here.
 * Tokens are read from <html> at build time of the theme (after the theme
 * store has toggled `.dark`), converted from oklch to rgb so MUI / Material
 * React Table can run alpha()/darken() on them. Missing tokens (e.g. jsdom,
 * where index.css isn't loaded) fall back to MUI's defaults.
 */

function readTokens() {
  const styles =
    typeof window === 'undefined' ? undefined : getComputedStyle(document.documentElement)
  return (name: string) => toMuiColor(styles?.getPropertyValue(`--color-${name}`) ?? '')
}

function main(main: string | undefined, contrastText?: string) {
  return main ? { main, ...(contrastText ? { contrastText } : {}) } : undefined
}

/** Drop keys whose value is undefined so createTheme keeps its defaults */
function defined<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T
}

export function createMuiTheme(mode: ThemeMode) {
  const token = readTokens()
  const onAccent = token('on-accent')

  const text = defined({ primary: token('foreground'), secondary: token('muted-foreground') })
  const background = defined({ default: token('background'), paper: token('card') })

  const palette: PaletteOptions = defined({
    mode,
    primary: main(token('primary'), token('primary-foreground')),
    secondary: main(token('accent'), token('accent-foreground')),
    error: main(token('critical'), onAccent),
    warning: main(token('warning')),
    success: main(token('good'), onAccent),
    info: main(token('series-1'), onAccent),
    divider: token('border'),
    text: Object.keys(text).length ? text : undefined,
    background: Object.keys(background).length ? background : undefined,
  })

  return createTheme({
    palette,
    typography: {
      fontFamily: 'inherit',
      fontSize: 13,
      button: { textTransform: 'none', fontWeight: 500 },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiTooltip: { defaultProps: { arrow: true } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    },
  })
}
