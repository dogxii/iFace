import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '@/ui'

/** Measures the selected tab so one pill can glide to it (like `useGlide` in `src/ui`). */
function usePillBox(ref: React.RefObject<HTMLElement | null>, selected: string) {
  const [box, setBox] = useState<{ x: number; w: number } | null>(null)
  const [ready, setReady] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: `selected` re-measures on change.
  useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const measure = () => {
      const el = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      setBox((prev) => {
        if (!el) return null
        const next = { x: el.offsetLeft, w: el.offsetWidth }
        return prev && prev.x === next.x && prev.w === next.w ? prev : next
      })
    }
    measure()
    const resizes = new ResizeObserver(measure)
    resizes.observe(list)
    return () => resizes.disconnect()
  }, [ref, selected])

  // Appear in place on mount; glide only on later changes.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return { box, ready }
}

/**
 * A plain ARIA tablist drawn like PawKit's pill tabs: one pill glides to the selected tab. The
 * detail page keeps its own tab buttons (rather than Radix Tabs) so the arrow keys stay free for
 * question navigation.
 */
export function PillTabList({
  label,
  selected,
  className,
  children,
}: {
  label: string
  /** The selected tab's value; the pill moves when it changes. */
  selected: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { box, ready } = usePillBox(ref, selected)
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
