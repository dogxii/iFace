import { ChevronRight } from 'lucide-react'
import {
  type ComponentProps,
  type CSSProperties,
  cloneElement,
  isValidElement,
  type ReactNode,
} from 'react'
import { cn } from './cn'

/** PawKit's grouped list, like iOS Settings: one card, rows split by an inset hairline. */
export function List({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('overflow-hidden rounded-xl bg-canvas shadow-card', className)} {...props} />
  )
}

/** A list with a small gray title above and an optional footnote below. */
export function ListSection({
  title,
  footer,
  className,
  listClassName,
  children,
}: {
  title?: ReactNode
  footer?: ReactNode
  className?: string
  listClassName?: string
  children: ReactNode
}) {
  return (
    <section className={cn('space-y-1.5', className)}>
      {title ? <h3 className="px-4 text-xs font-medium text-fg-subtle">{title}</h3> : null}
      <List className={listClassName}>{children}</List>
      {footer ? <p className="px-4 text-xs leading-relaxed text-fg-subtle">{footer}</p> : null}
    </section>
  )
}

/** A small rounded tile for a row's icon: white glyph on a solid color, as in iOS Settings. */
export function ListIcon({
  color = 'var(--ds-accent)',
  className,
  style,
  ...props
}: ComponentProps<'span'> & { color?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-[26px] shrink-0 place-items-center rounded-[7px] text-white [&_svg]:size-[15px]',
        className,
      )}
      style={{ background: color, ...style } as CSSProperties}
      {...props}
    />
  )
}

export interface ListItemProps extends Omit<ComponentProps<'button'>, 'title' | 'value'> {
  icon?: ReactNode
  title: ReactNode
  /** Second line under the title. */
  description?: ReactNode
  /** Secondary value on the right, e.g. "已连接". */
  value?: ReactNode
  /** A control on the right (Switch…). Rows with an accessory are not buttons. */
  accessory?: ReactNode
  chevron?: boolean
  /** Render the child (e.g. a router `Link`) as the row; its own children are replaced. */
  asChild?: boolean
}

/**
 * One row, at least 44px tall. The separator starts after the icon and is drawn inside the text
 * column, so it lines up with the title and disappears on the last row.
 */
export function ListItem({
  icon,
  title,
  description,
  value,
  accessory,
  chevron = !accessory,
  asChild,
  children,
  className,
  ...props
}: ListItemProps) {
  const inner = (
    <>
      {icon}
      <span className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2.5 pr-4 shadow-[inset_0_-0.5px_0_var(--ds-border)] group-last/item:shadow-none">
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-fg">{title}</span>
          {description ? (
            <span className="mt-0.5 block text-sm text-fg-subtle">{description}</span>
          ) : null}
        </span>
        {value ? <span className="shrink-0 text-fg-muted tabular-nums">{value}</span> : null}
        {accessory}
        {chevron ? <ChevronRight className="-mr-1 size-4 shrink-0 text-fg-subtle" /> : null}
      </span>
    </>
  )
  const classes = cn(
    'group/item flex w-full items-center gap-3 pl-4 text-base',
    !accessory && 'transition-colors duration-100 hover:bg-muted/60 active:bg-muted',
    className,
  )
  if (asChild && isValidElement<{ className?: string }>(children)) {
    return cloneElement(children, { className: cn(classes, children.props.className) }, inner)
  }
  if (accessory) return <div className={classes}>{inner}</div>
  return (
    <button type="button" className={classes} {...props}>
      {inner}
    </button>
  )
}
