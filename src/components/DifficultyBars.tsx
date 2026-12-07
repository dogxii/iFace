import { DIFFICULTY_LABELS, type Difficulty } from '@/types'
import { cn, Tag } from '@/ui'

/**
 * Tone per difficulty, for places that must colour it. Lists show difficulty as gray text: green,
 * amber and red mean mastered, needs review and destructive.
 */
export const DIFFICULTY_TONE = {
  1: 'success',
  2: 'warning',
  3: 'danger',
} as const satisfies Record<Difficulty, string>

/** Three ascending gray bars, filled up to the question's difficulty. */
export function DifficultyBars({ value, className }: { value: Difficulty; className?: string }) {
  return (
    <span className={cn('mr-1.5 inline-flex h-3 items-end gap-0.5', className)} aria-hidden>
      {[5, 8, 12].map((h, i) => (
        <span
          key={h}
          style={{ height: h }}
          className={cn('w-[3px] rounded-[1px]', i < value ? 'bg-fg-muted' : 'bg-line-strong')}
        />
      ))}
    </span>
  )
}

/** 初级 / 中级 / 高级 as quiet gray metadata. */
export function DifficultyTag({ value, className }: { value: Difficulty; className?: string }) {
  return <Tag className={className}>{DIFFICULTY_LABELS[value]}</Tag>
}
