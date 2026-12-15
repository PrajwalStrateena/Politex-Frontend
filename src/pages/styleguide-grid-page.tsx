import { MuiProvider } from '@/app/mui-provider'
import { GridStyleguide } from '@/features/styleguide'

/** /styleguide/grid — registered only when import.meta.env.DEV (see router.tsx) */
export function StyleguideGridPage() {
  return (
    <MuiProvider>
      <GridStyleguide />
    </MuiProvider>
  )
}
