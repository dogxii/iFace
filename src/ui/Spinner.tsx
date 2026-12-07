import { cn } from './cn'

const sizes = { sm: 'size-4', md: 'size-5', lg: 'size-6' }

export function Spinner({
  size = 'md',
  className,
  label = '加载中',
}: {
  size?: keyof typeof sizes
  className?: string
  label?: string
}) {
  return (
    <output aria-label={label} className={cn('inline-grid shrink-0', sizes[size], className)}>
      <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-full animate-spin">
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeOpacity=".2" strokeWidth="1.5" />
        <path
          d="M14.25 8A6.25 6.25 0 0 0 8 1.75"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </output>
  )
}
