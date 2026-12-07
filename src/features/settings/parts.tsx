import type { ReactNode } from 'react'
import { cn, List, ListItem, Switch } from '@/ui'

/**
 * A titled group of settings, as in iOS Settings: a small gray title (with an optional action on
 * the right), the rows in one white card, and an optional footnote. `plain` leaves the card out
 * for content that brings its own surface.
 */
export function SettingsGroup({
  title,
  action,
  footer,
  plain = false,
  className,
  listClassName,
  children,
}: {
  title?: ReactNode
  action?: ReactNode
  footer?: ReactNode
  plain?: boolean
  className?: string
  listClassName?: string
  children: ReactNode
}) {
  return (
    <section className={cn('flex flex-col gap-1.5', className)}>
      {title || action ? (
        <div className="flex min-h-7 items-end justify-between gap-4 px-4">
          {title ? <h3 className="pb-0.5 text-xs font-medium text-fg-subtle">{title}</h3> : null}
          {action ? <div className="-mr-2 flex shrink-0 items-center gap-1">{action}</div> : null}
        </div>
      ) : null}
      {plain ? children : <List className={listClassName}>{children}</List>}
      {footer ? <div className="px-4 text-xs leading-relaxed text-fg-subtle">{footer}</div> : null}
    </section>
  )
}

/** A list row with a switch; the title is the switch's label. */
export function SwitchItem({
  id,
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string
  title: ReactNode
  description?: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <ListItem
      title={
        <label htmlFor={id} className="cursor-pointer">
          {title}
        </label>
      }
      description={description}
      accessory={
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          className="ml-2"
        />
      }
    />
  )
}

/**
 * A static row inside a `List`: an optional leading element, text, and anything on the right.
 * The inset separator matches `ListItem`'s.
 */
export function StaticRow({
  leading,
  children,
  trailing,
  className,
}: {
  leading?: ReactNode
  children: ReactNode
  trailing?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('group/item flex items-center gap-3 pl-4 text-base', className)}>
      {leading}
      <div className="flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2.5 pr-4 shadow-[inset_0_-0.5px_0_var(--ds-border)] group-last/item:shadow-none">
        <div className="min-w-0 flex-1">{children}</div>
        {trailing ? <div className="flex shrink-0 items-center gap-2">{trailing}</div> : null}
      </div>
    </div>
  )
}

export function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={cn('size-4', className)}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

/** Scrollable body shared by every settings tab; `footer` stays pinned below it. */
export function SettingsBody({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-8 sm:px-6">
        <div className="flex flex-col gap-6">{children}</div>
      </div>
      {footer ? (
        <div className="shrink-0 bg-page/85 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-0.5px_0_var(--ds-border)] backdrop-blur-md sm:px-6 sm:pb-3">
          {footer}
        </div>
      ) : null}
    </>
  )
}
