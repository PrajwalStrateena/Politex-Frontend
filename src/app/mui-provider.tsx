import '@fontsource/noto-sans-devanagari/devanagari-400.css'
import '@fontsource/noto-sans-devanagari/devanagari-600.css'
import '@/i18n'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { useMemo, type ReactNode } from 'react'
import { createMuiTheme } from '@/styles/mui-theme'
import { useThemeStore } from '@/store/theme-store'

/**
 * Material UI context for the lazily loaded grid / Masters screens. Kept out
 * of the global providers so the dashboard bundle never loads MUI.
 * `enableCssLayer` puts Emotion styles in `@layer mui` (ordered in index.css)
 * so Tailwind utilities override MUI without !important. No CssBaseline: the
 * app's own base styles stay in charge.
 */
export function MuiProvider({ children }: { children: ReactNode }) {
  const mode = useThemeStore((s) => s.theme)
  const theme = useMemo(() => createMuiTheme(mode), [mode])

  return (
    <StyledEngineProvider enableCssLayer>
      <ThemeProvider theme={theme}>
        <LocalizationProvider dateAdapter={AdapterDayjs}>{children}</LocalizationProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  )
}
