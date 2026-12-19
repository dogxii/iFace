import { useEffect } from 'react'
import { cn, Kbd } from '@/ui'

// ─── Shortcut Hints ───────────────────────────────────────────────────────────

function Hint({ k, children }: { k: string; children: string }) {
  return (
    <span className="flex items-center gap-1">
      <Kbd>{k}</Kbd>
      <span>{children}</span>
    </span>
  )
}

export function ShortcutHints({ answerVisible }: { answerVisible: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-fg-subtle max-sm:hidden">
      {!answerVisible ? <Hint k="Space">查看答案</Hint> : null}
      <Hint k="→">下一题</Hint>
      <Hint k="←">上一题</Hint>
      <Hint k="N">笔记</Hint>
      <Hint k="L">本模块</Hint>
      <Hint k="A">AI 助手</Hint>
    </div>
  )
}

// ─── Streak Celebration ───────────────────────────────────────────────────────

export interface StreakCelebrationProps {
  streak: number
  onDone: () => void
}

export function StreakCelebration({ streak, onDone }: StreakCelebrationProps) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200)
    return () => clearTimeout(t)
  }, [onDone])

  const milestones: Record<number, { emoji: string; message: string; tone: string }> = {
    3: { emoji: '🔥', message: '连续 3 题！保持住！', tone: 'bg-warning' },
    5: { emoji: '⚡', message: '5 连击！状态很好！', tone: 'bg-accent' },
    10: { emoji: '🚀', message: '10 连击！你太厉害了！', tone: 'bg-success' },
    20: { emoji: '👑', message: '20 连击！无人能挡！', tone: 'bg-warning' },
    50: { emoji: '🏆', message: '50 连击！传说级别！', tone: 'bg-danger' },
  }

  const hit = [50, 20, 10, 5, 3].find((l) => streak === l)
  if (!hit) return null

  const { emoji, message, tone } = milestones[hit]

  return (
    <output
      className="pointer-events-none fixed top-1/2 left-1/2 z-[9998] flex flex-col items-center gap-2"
      style={{ animation: 'streak-pop 2.2s var(--ease-spring) both' }}
    >
      <span className="text-6xl leading-none drop-shadow-lg">{emoji}</span>
      <span
        className={cn(
          'rounded-full px-5 py-2 text-base font-semibold text-white shadow-popover',
          tone,
        )}
      >
        {message}
      </span>
    </output>
  )
}
