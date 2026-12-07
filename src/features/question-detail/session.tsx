import { ArrowLeft, RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { Box, Button, cn, Kbd, Progress, ProgressRing, Stat } from '@/ui'

// ─── Session Progress ─────────────────────────────────────────────────────────

export interface SessionProgressProps {
  current: number
  total: number
  onExit: () => void
}

export function SessionProgress({ current, total, onExit }: SessionProgressProps) {
  const percent = total > 0 ? (current / total) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <Button variant="ghost" size="sm" className="-ml-2 text-fg-muted" onClick={onExit}>
        <ArrowLeft />
        退出练习
      </Button>
      <div className="ml-auto flex items-center gap-2.5">
        <Progress value={percent} className="w-24" aria-label="练习进度" />
        <span className="text-xs font-medium whitespace-nowrap text-fg-muted tabular-nums">
          {current} / {total}
        </span>
      </div>
    </div>
  )
}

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

  const milestones: Record<number, { emoji: string; message: string }> = {
    3: { emoji: '🔥', message: '连续 3 题！保持住！' },
    5: { emoji: '⚡', message: '5 连击！状态很好！' },
    10: { emoji: '🚀', message: '10 连击！你太厉害了！' },
    20: { emoji: '👑', message: '20 连击！无人能挡！' },
    50: { emoji: '🏆', message: '50 连击！传说级别！' },
  }

  const hit = [50, 20, 10, 5, 3].find((l) => streak === l)
  if (!hit) return null

  const { emoji, message } = milestones[hit]

  return (
    <output
      className="pointer-events-none fixed top-1/2 left-1/2 z-[9998] flex flex-col items-center gap-2"
      style={{ animation: 'streak-pop 2.2s var(--ease-spring) both' }}
    >
      <span className="text-6xl leading-none drop-shadow-lg">{emoji}</span>
      <span className="rounded-full bg-elevated px-5 py-2 text-base font-semibold text-fg shadow-popover">
        {message}
      </span>
    </output>
  )
}

// ─── Session Completion ──────────────────────────────────────────────────────

export interface SessionCompletionCardProps {
  mastered: number
  review: number
  unlearned: number
  total: number
  retryCount: number
  onRetry: () => void
  onBackToPractice: () => void
  onDashboard: () => void
}

export function SessionCompletionCard({
  mastered,
  review,
  unlearned,
  total,
  retryCount,
  onRetry,
  onBackToPractice,
  onDashboard,
}: SessionCompletionCardProps) {
  const masteredPercent = total > 0 ? Math.round((mastered / total) * 100) : 0
  const hasRetry = retryCount > 0

  const allMastered = mastered === total
  const stats = [
    { label: '已掌握', value: mastered, tone: 'text-success' },
    { label: '待复习', value: review, tone: 'text-warning' },
    { label: '未学习', value: unlearned, tone: 'text-fg-muted' },
  ]

  return (
    <Box padding="md" className="flex flex-col gap-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-fg">本轮完成</h2>
          <p className="mt-1 text-sm leading-relaxed text-fg-muted">
            {hasRetry
              ? `还有 ${retryCount} 道没完全掌握，趁记忆还热重练一遍。`
              : '这一轮全部掌握。'}
          </p>
        </div>
        <div className="relative grid size-16 shrink-0 place-items-center">
          <ProgressRing
            value={masteredPercent}
            size={64}
            stroke={5}
            className={cn(
              'absolute inset-0',
              allMastered && '[&>circle:last-child]:stroke-success',
            )}
          />
          <span className="text-center leading-none">
            <span className="block text-base font-semibold text-fg tabular-nums">
              {masteredPercent}%
            </span>
            <span className="text-2xs text-fg-subtle">掌握</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 rounded-xl bg-subtle">
        {stats.map((item) => (
          <Stat
            key={item.label}
            label={item.label}
            value={<span className={item.tone}>{item.value}</span>}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-2 max-sm:flex-col">
        <Button variant="primary" onClick={hasRetry ? onRetry : onBackToPractice}>
          <RotateCcw />
          {hasRetry ? `重练 ${retryCount} 题` : '继续练习'}
        </Button>
        {hasRetry ? (
          <Button variant="secondary" onClick={onBackToPractice}>
            调整练习
          </Button>
        ) : null}
        <Button variant="ghost" onClick={onDashboard}>
          回概览
        </Button>
      </div>
    </Box>
  )
}
