import type { ReactNode } from 'react'
import { cn } from './cn'

/**
 * Toolbar row of a page, right under the app's top bar: breadcrumb / title on the left, actions
 * on the right. It scrolls away with the page unless `sticky` (desktop only), which a page whose
 * actions are used while reading (the question detail toolbar) asks for.
 */
export function PageHeader({
  title,
  actions,
  sticky = false,
  className,
}: {
  title: ReactNode
  actions?: ReactNode
  sticky?: boolean
  className?: string
}) {
  return (
    <header
      className={cn(
        'z-30 flex h-13 shrink-0 items-center gap-2 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6',
        sticky && 'lg:sticky lg:top-13',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-fg-subtle">{title}</div>
      {actions ? <div className="flex items-center gap-1.5">{actions}</div> : null}
    </header>
  )
}

export function Breadcrumb({ items }: { items: { label: ReactNode; onClick?: () => void }[] }) {
  return (
    <nav aria-label="面包屑" className="flex min-w-0 items-center gap-1.5">
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: breadcrumb order is stable
          <span key={index} className="flex min-w-0 items-center gap-1.5">
            {item.onClick && !last ? (
              <button type="button" onClick={item.onClick} className="truncate hover:text-fg">
                {item.label}
              </button>
            ) : (
              <span className={cn('truncate', last && 'font-medium text-fg')}>{item.label}</span>
            )}
            {last ? null : <span className="text-line-strong">/</span>}
          </span>
        )
      })}
    </nav>
  )
}

/** Page title block with optional actions, used at the top of page content. */
export function PageTitle({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {description ? <p className="mt-1 text-base text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function SectionHeader({
  title,
  action,
  className,
}: {
  title: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-3 flex items-center justify-between gap-4', className)}>
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      {action ? <div className="text-sm text-fg-subtle">{action}</div> : null}
    </div>
  )
}
