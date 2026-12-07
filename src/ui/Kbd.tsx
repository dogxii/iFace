import type { HTMLAttributes } from 'react'
import { cn } from './cn'

export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-[5px] bg-muted px-1 font-sans text-2xs leading-none font-medium text-fg-muted shadow-[inset_0_-1px_0_var(--ds-border)] select-none',
        className,
      )}
      {...props}
    />
  )
}
