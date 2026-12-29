import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { Spinner } from '@/components/ui/loader'
import { cn } from '@/lib/utils'

// shadcn/ui button: same variant names as before, plus `secondary` and `link`
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none select-none focus-visible:ring-[3px] focus-visible:ring-primary/25 disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-critical/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_1px_2px_oklch(0.2_0.05_268/0.25),inset_0_1px_0_oklch(1_0_0/0.14)] hover:bg-primary/90 active:translate-y-px',
        secondary: 'bg-muted text-foreground shadow-xs hover:bg-muted/70',
        outline:
          'border bg-card shadow-xs hover:border-primary/30 hover:bg-primary/5 hover:text-foreground focus-visible:border-primary/40',
        ghost: 'hover:bg-muted hover:text-foreground',
        destructive:
          'bg-destructive text-on-accent shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/25',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5',
        md: 'h-9 px-4 py-2 has-[>svg]:px-3',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'md' },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** An API call started by this button is in progress: spinner, and no second click */
    loading?: boolean
  }

export function Button({
  className,
  variant,
  size,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  )
}
