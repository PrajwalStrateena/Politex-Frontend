import type { ReactNode } from 'react'

/**
 * A titled group of fields in a form dialog, two columns from the small breakpoint.
 * Fields inside are FieldShell (features/masters/components/master-form-dialog).
 */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

/** A message about the whole form (the server refused it, it could not be saved), under its fields. */
export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg bg-critical/10 px-3 py-2 text-sm text-critical">
      {children}
    </p>
  )
}
