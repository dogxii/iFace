import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps, HTMLAttributes } from 'react'
import { cn } from './cn'

/**
 * PawKit's card: a quiet white surface on the gray page, layered by a soft shadow and never a
 * border. `flat` is one step of gray instead, for blocks nested inside another card.
 */
const boxVariants = cva('rounded-card', {
  variants: {
    padding: { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' },
    elevation: {
      card: 'bg-canvas shadow-card',
      flat: 'bg-subtle',
      raised: 'bg-elevated shadow-raised',
    },
    interactive: {
      true: 'cursor-pointer transition-[box-shadow,transform] duration-200 ease-pk hover:shadow-card-hover active:scale-[0.99] active:duration-75',
      false: '',
    },
  },
  defaultVariants: { padding: 'none', elevation: 'card', interactive: false },
})

export interface BoxProps extends ComponentProps<'div'>, VariantProps<typeof boxVariants> {}

/** Card — the base surface for content blocks, lists and panels. */
export function Box({ className, padding, elevation, interactive, ...props }: BoxProps) {
  return (
    <div className={cn(boxVariants({ padding, elevation, interactive }), className)} {...props} />
  )
}

export function BoxHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h3 className="text-md font-semibold text-fg">{title}</h3>
        {description ? <p className="mt-0.5 text-sm text-fg-muted">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  )
}

/** A row of stats separated by hairlines, as on the dashboard. */
export function StatGroup({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'grid divide-x divide-line rounded-card bg-canvas shadow-card [grid-template-columns:repeat(auto-fit,minmax(0,1fr))]',
        className,
      )}
      {...props}
    />
  )
}

export function Stat({
  label,
  value,
  unit,
  hint,
  hintTone = 'neutral',
  indicator,
}: {
  label: React.ReactNode
  value: React.ReactNode
  unit?: React.ReactNode
  hint?: React.ReactNode
  hintTone?: 'neutral' | 'positive'
  indicator?: React.ReactNode
}) {
  return (
    <div className="px-5 py-4">
      <div className="flex items-center gap-1.5 text-xs text-fg-muted">
        {indicator}
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums text-fg">
        {value}
        {unit ? (
          <span className="ml-1 text-sm font-normal tracking-normal text-fg-subtle">{unit}</span>
        ) : null}
      </div>
      {hint ? (
        <div
          className={cn(
            'mt-0.5 text-xs',
            hintTone === 'positive' ? 'text-success' : 'text-fg-subtle',
          )}
        >
          {hint}
        </div>
      ) : null}
    </div>
  )
}

const STAT_ICON_TONE = {
  neutral: 'bg-muted text-fg-muted',
  accent: 'bg-accent-subtle text-accent',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
} as const

/** A stat in its own card with an icon tile; keep the tile gray unless its color means something. */
export function StatCard({
  icon,
  tone = 'neutral',
  label,
  value,
  unit,
  hint,
  className,
}: {
  icon: React.ReactNode
  tone?: keyof typeof STAT_ICON_TONE
  label: React.ReactNode
  value: React.ReactNode
  unit?: React.ReactNode
  hint?: React.ReactNode
  className?: string
}) {
  return (
    <Box padding="md" className={cn('flex items-center gap-3.5', className)}>
      <span
        aria-hidden
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-[18px]',
          STAT_ICON_TONE[tone],
        )}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-xs text-fg-subtle">{label}</div>
        <div className="truncate text-xl leading-7 font-semibold whitespace-nowrap tabular-nums text-fg">
          {value}
          {unit ? (
            <span className="ml-0.5 text-sm font-medium">{unit}</span>
          ) : null}
        </div>
        {hint ? <div className="truncate text-2xs text-fg-subtle">{hint}</div> : null}
      </div>
    </Box>
  )
}
