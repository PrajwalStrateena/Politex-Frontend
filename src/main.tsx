import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { Providers } from '@/app/providers'
import { router } from '@/app/router'
// Bundled fonts (no request to Google): Inter for English, Noto Sans Devanagari for Marathi and Hindi
import '@fontsource-variable/inter'
import '@fontsource-variable/noto-sans-devanagari'
import '@/styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
)
