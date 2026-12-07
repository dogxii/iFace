import { type ComponentProps, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { cn } from './cn'

interface HighlightBox {
  x: number
  y: number
  w: number
  h: number
}

/**
 * PawKit's Fluid Hover: one highlight glides between items instead of blinking at every gap.
 * Mark each interactive child with `data-fluid-item`; with `activeValue`, the highlight rests on
 * the child whose `data-value` matches when the pointer leaves.
 */
export function FluidHover({
  className,
  children,
  orientation = 'vertical',
  activeValue,
  highlightClassName,
  ...props
}: ComponentProps<'div'> & {
  orientation?: 'vertical' | 'horizontal'
  activeValue?: string
  highlightClassName?: string
}) {
  const root = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<HighlightBox | null>(null)
  const [visible, setVisible] = useState(false)
  const [gliding, setGliding] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const moveTo = useCallback((el: HTMLElement | null) => {
    const r = root.current
    if (!el || !r) return false
    const a = r.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    setBox({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height })
    return true
  }, [])

  const rest = useCallback(() => {
    window.clearTimeout(timer.current)
    const el =
      activeValue && root.current
        ? ([...root.current.querySelectorAll<HTMLElement>('[data-fluid-item]')].find(
            (node) => node.dataset.value === activeValue,
          ) ?? null)
        : null
    if (el && moveTo(el)) {
      setVisible(true)
      requestAnimationFrame(() => setGliding(true))
    } else {
      setVisible(false)
      timer.current = window.setTimeout(() => setGliding(false), 350)
    }
  }, [activeValue, moveTo])

  useLayoutEffect(() => {
    rest()
    const r = root.current
    if (!r) return
    // Items change width when fonts load or counts update; keep the resting highlight on target.
    const resizes = new ResizeObserver(() => rest())
    resizes.observe(r)
    return () => {
      resizes.disconnect()
      window.clearTimeout(timer.current)
    }
  }, [rest])

  const onOver = (event: React.PointerEvent | React.FocusEvent) => {
    if ('pointerType' in event && event.pointerType === 'touch') return
    const el = (event.target as HTMLElement).closest<HTMLElement>('[data-fluid-item]')
    if (!el || !root.current?.contains(el)) return
    window.clearTimeout(timer.current)
    moveTo(el)
    if (!visible) {
      setVisible(true)
      requestAnimationFrame(() => setGliding(true))
    }
  }

  return (
    // The handlers only move a decorative highlight; the items themselves stay the controls.
    // biome-ignore lint/a11y/noStaticElementInteractions: pointer tracking, not an interaction
    <div
      ref={root}
      onPointerOver={onOver}
      onFocus={onOver}
      onPointerLeave={rest}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node)) rest()
      }}
      className={cn(
        'relative flex',
        orientation === 'vertical' ? 'flex-col' : 'flex-row items-center',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-0 left-0 rounded-lg bg-muted',
          'transition-[opacity,translate,width,height] ease-spring',
          gliding ? 'duration-350' : 'duration-0',
          visible ? 'opacity-100' : 'opacity-0',
          highlightClassName,
        )}
        style={
          box
            ? { translate: `${box.x}px ${box.y}px`, width: box.w, height: box.h }
            : { width: 0, height: 0 }
        }
      />
      {children}
    </div>
  )
}
