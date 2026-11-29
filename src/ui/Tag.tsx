import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from './cn'
import { StatusDot, type StatusTone } from './StatusDot'

const tagVariants = cva(
  'inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-md border px-2 text-xs font-medium whitespace-nowrap [&_svg]:size-3',
  {
    variants: {
      variant: {
        outline: 'border-line text-fg-muted',
        soft: 'border-line bg-muted text-fg-muted',
        accent: 'border-accent/20 bg-accent-subtle text-accent',
        success: 'border-success/20 bg-success-subtle text-success',
        warning: 'border-warning/20 bg-warning-subtle text-warning',
        danger: 'border-danger/20 bg-danger-subtle text-danger',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
)

export interface TagProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof tagVariants> {
  /** Show a leading status dot. */
  dot?: StatusTone
}

export function Tag({ className, variant, dot, children, ...props }: TagProps) {
  return (
    <span className={cn(tagVariants({ variant }), className)} {...props}>
      {dot ? <StatusDot tone={dot} /> : null}
      {children}
    </span>
  )
}
