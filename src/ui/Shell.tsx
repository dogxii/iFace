import { ChevronLeft } from 'lucide-react'
import type { HTMLAttributes, ReactNode } from 'react'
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

/**
 * Centered page column under the top bar, as in iFace 1.4. Its side padding matches the bar's,
 * so page titles line up with the brand.
 */
export function Page({
  width = 'default',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { width?: 'default' | 'wide' | 'narrow' }) {
  return (
    <div
      className={cn(
        'mx-auto px-4 pt-6 pb-12 sm:px-8 sm:pt-7 lg:px-12',
        width === 'default' && 'max-w-[1160px]',
        width === 'wide' && 'max-w-[1240px]',
        width === 'narrow' && 'max-w-[860px]',
        className,
      )}
      {...props}
    />
  )
}

/** Page title row with optional actions; `back` adds a small parent link above the title. */
export function PageTitle({
  title,
  description,
  actions,
  back,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: { label: string; onClick: () => void }
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-4 gap-y-3', className)}>
      <div className="min-w-0">
        {back ? (
          <button
            type="button"
            onClick={back.onClick}
            className="-ml-0.5 mb-1.5 flex items-center gap-0.5 rounded text-sm text-fg-subtle transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" />
            {back.label}
          </button>
        ) : null}
        <h1 className="text-[22px] leading-8 font-bold tracking-tight text-fg">{title}</h1>
        {description ? <p className="mt-1 text-sm text-fg-subtle">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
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
