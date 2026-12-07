import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCheck,
  History,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { relativeTime } from '@/features/question-list/listQuery'
import { useQuestions } from '@/hooks/useQuestions'
import { createPracticeSessionPath } from '@/lib/practiceSession'
import { useStudyState } from '@/store/useStudyStore'
import { DIFFICULTY_LABELS } from '@/types'
import {
  Box,
  Button,
  cn,
  EmptyState,
  Page,
  PageTitle,
  Select,
  Skeleton,
  StatCard,
  Tooltip,
  toast,
} from '@/ui'
import {
  buildWeakItems,
  countByModule,
  daysToClear,
  sortWeakItems,
  WEAK_SORT_OPTIONS,
  type WeakItem,
  type WeakSort,
  weakStats,
} from './weakPoints'

export default function WeakPointsPage() {
  const navigate = useNavigate()
  const { allQuestions, initializing } = useQuestions()
  const records = useStudyState((s) => s.records)
  const setStatus = useStudyState((s) => s.setStatus)
  const restoreRecords = useStudyState((s) => s.restoreRecords)
  const dailyGoal = useStudyState((s) => s.dailyGoal)
  const [module, setModule] = useState<string | null>(null)
  const [sort, setSort] = useState<WeakSort>('oldest')
  const [now] = useState(() => Date.now())

  const items = useMemo(
    () => buildWeakItems(allQuestions, records, now),
    [allQuestions, records, now],
  )
  const modules = useMemo(() => countByModule(items), [items])
  const stats = useMemo(() => weakStats(items), [items])
  const activeModule = module && modules.some((m) => m.moduleKey === module) ? module : null

  const displayItems = useMemo(
    () =>
      sortWeakItems(
        activeModule ? items.filter((i) => i.question.moduleKey === activeModule) : items,
        sort,
      ),
    [activeModule, items, sort],
  )
  const sessionIds = useMemo(() => displayItems.map((i) => i.question.id), [displayItems])

  const startSession = (firstId = sessionIds[0]) => {
    if (!firstId) return
    navigate(createPracticeSessionPath(firstId, sessionIds))
  }

  const markMastered = async (targets: WeakItem[]) => {
    if (targets.length === 0) return
    const previous = targets.map((t) => t.record)
    for (const { question } of targets) await setStatus(question.id, 'mastered')
    toast.success(targets.length === 1 ? '已标为掌握' : `已将 ${targets.length} 道题标为掌握`, {
      description: targets.length === 1 ? targets[0].question.question : undefined,
      action: { label: '撤销', onClick: () => restoreRecords(previous) },
    })
  }

  if (initializing) {
    return (
      <Page>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-6 h-[84px] w-full rounded-xl" />
        <Box className="mt-6">
          {Array.from({ length: 6 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder rows
            <div key={i} className="flex items-center gap-3 px-4 py-4">
              <Skeleton className="size-6 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </Box>
      </Page>
    )
  }

  return (
    <Page>
      <PageTitle
        title="薄弱点"
        actions={
          sessionIds.length > 0 ? (
            <Button variant="primary" onClick={() => startSession()}>
              <Play />
              集中攻克
            </Button>
          ) : null
        }
      />

      {items.length === 0 ? (
        <EmptyState
          className="mt-8 py-20"
          icon={<Target />}
          title="暂无待复习题目"
          description="刷题时把没把握的题标为「待复习」，它们会出现在这里。"
          action={
            <Button asChild variant="primary" size="sm">
              <Link to="/questions">
                去刷题
                <ArrowRight />
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard
              icon={<Target />}
              tone="warning"
              label="待复习"
              value={stats.total}
              unit="道"
            />
            <StatCard
              icon={<CalendarClock />}
              tone={stats.due > 0 ? 'warning' : 'neutral'}
              label="今天到期"
              value={stats.due}
              unit="道"
            />
            <StatCard
              icon={<RotateCcw />}
              label="平均复习"
              value={stats.avgReviewCount.toFixed(1)}
              unit="次"
            />
            <StatCard
              icon={<History />}
              label="最久未复习"
              value={stats.oldest ? relativeTime(stats.oldest, now) : '—'}
            />
          </div>

          {modules.length > 1 ? (
            <div
              role="toolbar"
              aria-label="按模块筛选"
              className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
            >
              <ModuleChip
                label="全部"
                count={items.length}
                active={activeModule === null}
                onClick={() => setModule(null)}
              />
              {modules.map((m) => (
                <ModuleChip
                  key={m.moduleKey}
                  label={m.module}
                  count={m.count}
                  active={activeModule === m.moduleKey}
                  onClick={() => setModule(activeModule === m.moduleKey ? null : m.moduleKey)}
                />
              ))}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Select
                value={sort}
                onValueChange={(v) => setSort(v as WeakSort)}
                options={WEAK_SORT_OPTIONS}
                size="sm"
                label="排序"
                className="w-36"
              />
              <span className="text-sm text-fg-subtle tabular-nums">
                {displayItems.length} 道题
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => markMastered(displayItems)}>
              <CheckCheck />
              {activeModule ? `本模块全部标为掌握` : '全部标为掌握'}
            </Button>
          </div>

          <Box className="mt-3 overflow-hidden">
            {displayItems.map((item, index) => (
              <WeakRow
                key={item.question.id}
                item={item}
                rank={index + 1}
                now={now}
                onOpen={() => startSession(item.question.id)}
                onMastered={() => markMastered([item])}
              />
            ))}
          </Box>

          {displayItems.length >= 10 ? (
            <p className="mt-4 px-4 text-sm text-fg-subtle">
              共 {displayItems.length} 道薄弱题，按每天 {dailyGoal} 道的目标，约{' '}
              {daysToClear(displayItems.length, dailyGoal)} 天可以全部过一遍。
            </p>
          ) : null}
        </>
      )}
    </Page>
  )
}

function ModuleChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'bg-accent-subtle text-accent'
          : 'bg-muted text-fg-muted hover:bg-muted-hover hover:text-fg',
      )}
    >
      {label}
      <span className={cn('tabular-nums', active ? 'text-accent/70' : 'text-fg-subtle')}>
        {count}
      </span>
    </button>
  )
}

function WeakRow({
  item,
  rank,
  now,
  onOpen,
  onMastered,
}: {
  item: WeakItem
  rank: number
  now: number
  onOpen: () => void
  onMastered: () => void
}) {
  const { question, record, due } = item
  return (
    <div className="group/row relative flex items-start gap-3 pl-4 transition-colors duration-100 hover:bg-muted/60">
      <span className="flex h-[50px] w-5 shrink-0 items-center justify-center self-start text-sm text-fg-subtle tabular-nums">
        {rank}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pr-3 shadow-[inset_0_-0.5px_0_var(--ds-border)] group-last/row:shadow-none">
        <div className="min-w-0 flex-1">
          <Link
            to={`/questions/${question.id}`}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return
              event.preventDefault()
              onOpen()
            }}
            className="line-clamp-2 text-md leading-[22px] font-medium text-fg outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {question.question}
          </Link>
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-fg-subtle">
            <span className="min-w-0 truncate">
              {question.module} · {DIFFICULTY_LABELS[question.difficulty]} ·{' '}
              {relativeTime(record.lastUpdated, now)}标记
              {record.reviewCount > 0 ? ` · 复习 ${record.reviewCount} 次` : ''}
            </span>
          </div>
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          {due ? null : (
            <Tooltip content="标记不满一天，明天再复习效果更好">
              <span className="text-xs text-fg-subtle max-sm:hidden">明天到期</span>
            </Tooltip>
          )}
          <Tooltip content="标为已掌握">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`将「${question.question}」标为已掌握`}
              onClick={onMastered}
              className="text-fg-subtle hover:text-success md:opacity-0 md:group-hover/row:opacity-100 md:focus-visible:opacity-100"
            >
              <Check />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}
