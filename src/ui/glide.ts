import { type RefObject, useLayoutEffect, useState } from 'react'

export interface GlideBox {
  x: number
  w: number
}

/**
 * Tracks the selected item inside `ref` (matched by `selector`) so one indicator can glide to it,
 * PawKit-style. Prefer ARIA state in the selector (`aria-selected`): a Tooltip wrapped around a
 * trigger overwrites its `data-state`. `ready` turns true a frame after the first measurement, so the indicator appears
 * in place instead of sliding in from the left on mount.
 */
export function useGlide(ref: RefObject<HTMLElement | null>, selector: string) {
  const [box, setBox] = useState<GlideBox | null>(null)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const measure = () => {
      const el = list.querySelector<HTMLElement>(selector)
      setBox((prev) => {
        if (!el) return null
        const next = { x: el.offsetLeft, w: el.offsetWidth }
        return prev && prev.x === next.x && prev.w === next.w ? prev : next
      })
    }
    measure()
    const mutations = new MutationObserver(measure)
    mutations.observe(list, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-state', 'aria-selected', 'aria-checked'],
    })
    const resizes = new ResizeObserver(measure)
    resizes.observe(list)
    const frame = requestAnimationFrame(() => setReady(true))
    return () => {
      mutations.disconnect()
      resizes.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [ref, selector])

  return { box, ready }
}
