import { type ComponentProps, type ReactNode, useRef } from 'react'
import { cn, useGlide } from '@/ui'

/**
 * A plain ARIA tablist drawn like PawKit's pill tabs: one pill glides to the selected tab. The
 * detail page keeps its own tab buttons (rather than Radix Tabs) so the arrow keys stay free for
 * question navigation.
 */
export function PillTabList({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { box, ready } = useGlide(ref, '[role="tab"][aria-selected="true"]')
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      data-measured={box ? '' : undefined}
      className={cn(
        'group/pills relative inline-flex min-w-0 items-center rounded-[10px] bg-muted p-[3px]',
        className,
      )}
    >
      {box ? (
        <span
          aria-hidden
          className={cn(
            'absolute top-[3px] bottom-[3px] left-0 rounded-[7px] bg-elevated shadow-card',
            ready && 'transition-[translate,width] duration-400 ease-spring',
          )}
          style={{ translate: `${box.x}px 0`, width: box.w }}
        />
      ) : null}
      {children}
    </div>
  )
}

export function PillTab({
  selected,
  className,
  ...props
}: ComponentProps<'button'> & { selected: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={cn(
        'relative z-10 inline-flex h-7 items-center gap-1.5 rounded-[7px] px-3 text-sm font-medium whitespace-nowrap text-fg-muted transition-colors duration-200 ease-pk outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-fg [&_svg]:size-3.5',
        'group-not-data-[measured]/pills:aria-selected:bg-elevated group-not-data-[measured]/pills:aria-selected:shadow-card',
        className,
      )}
      {...props}
    />
  )
}
