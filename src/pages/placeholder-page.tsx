import { Construction } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { findNavItem } from '@/config/navigation'

/** Stand-in for menu entries whose module hasn't been built yet. */
export function PlaceholderPage() {
  const { pathname } = useLocation()
  const item = findNavItem(pathname)?.item
  const Icon = item?.icon ?? Construction

  return (
    <section className="flex flex-col items-center gap-4 py-24 text-center">
      <div className="rounded-2xl bg-primary/10 p-4 text-primary">
        <Icon className="size-8" aria-hidden />
      </div>
      <h1 className="text-2xl font-semibold">{item?.label ?? 'Coming soon'}</h1>
      {item?.description && <p className="max-w-md text-muted-foreground">{item.description}</p>}
      <p className="rounded-full border border-dashed px-3 py-1 text-xs text-muted-foreground">
        This module is coming soon
      </p>
      <Link to="/" className="text-sm text-primary underline-offset-4 hover:underline">
        Back to dashboard
      </Link>
    </section>
  )
}
