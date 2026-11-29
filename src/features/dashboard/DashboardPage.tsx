import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Download,
  EyeOff,
  FileText,
  Hourglass,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DifficultyTag } from '@/components/DifficultyBars'
import { ModuleDot, ModuleMark } from '@/components/ModuleMark'
import { dataSource } from '@/data/source'
import { useQuestions } from '@/hooks/useQuestions'
import { createPracticeSessionPath } from '@/lib/practiceSession'
import { preloadPath } from '@/lib/routePreload'
import { useAuthState } from '@/store/useAuthStore'
import { useLibraryState } from '@/store/useLibraryStore'
import { useStudyState } from '@/store/useStudyStore'
import { useUIState } from '@/store/useUIStore'
import { DIFFICULTY_LABELS, type Question, type QuestionNote, type StudyStatus } from '@/types'
import {
  Box,
  BoxHeader,
  Button,
  cn,
  EmptyState,
  Kbd,
  Page,
  PageTitle,
  Progress,
  ProgressRing,
  Skeleton,
  StatCard,
  StatusDot,
  type StatusTone,
  StepProgress,
  Tag,
} from '@/ui'
import {
  type ActivityDay,
  activityCalendar,
  estimateMinutes,
  greeting,
  lastStudiedQuestion,
  type ModuleProgress,
  moduleProgress,
  progressCounts,
} from './dashboardData'

const STATUS_TONE: Record<StudyStatus, StatusTone> = {
  mastered: 'success',
  review: 'warning',
  unlearned: 'neutral',
}
const STATUS_TEXT: Record<StudyStatus, string> = {
  mastered: '已掌握',
  review: '待复习',
  unlearned: '新题',
}

function useNotes(): QuestionNote[] {
  const [notes, setNotes] = useState<QuestionNote[]>([])
  useEffect(() => {
    let cancelled = false
    const load = () =>
      dataSource()
        .notes.list()
        .then((list) => !cancelled && setNotes(list))
        .catch(() => {})
    void load()
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      window.removeEventListener('focus', load)
    }
  }, [])
  return notes
}

function ContinueCard({
  question,
  status,
  dailyPath,
  todayCount,
  dailyGoal,
  masteredThisWeek,
}: {
  question: Question | undefined
  status: StudyStatus
  dailyPath: string
  todayCount: number
  dailyGoal: number
  masteredThisWeek: number
}) {
  const steps = Array.from({ length: dailyGoal }, (_, i) =>
    i < todayCount
      ? ('done' as const)
      : i === todayCount
        ? ('current' as const)
        : ('todo' as const),
  )
  const remaining = Math.max(0, dailyGoal - todayCount)

  return (
    <Box className="grid overflow-hidden md:grid-cols-[minmax(0,1fr)_240px]">
      <div className="p-6">
        {question ? (
          <>
            <p className="flex items-center gap-1.5 text-xs text-fg-subtle">
              <Clock className="size-3.5" />
              {status === 'unlearned' ? '推荐从这里开始' : '继续上次'}
            </p>
            <h3 className="mt-2.5 text-lg leading-relaxed font-semibold tracking-tight text-fg">
              {question.question}
            </h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Tag className="pl-1">
                <ModuleMark moduleKey={question.moduleKey} size="sm" />
                {question.module}
              </Tag>
              <DifficultyTag value={question.difficulty} />
              {status !== 'unlearned' ? (
                <Tag dot={STATUS_TONE[status]}>{STATUS_TEXT[status]}</Tag>
              ) : null}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="primary" asChild>
                <Link to={`/questions/${question.id}`}>
                  {status === 'unlearned' ? '开始' : '继续'}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild>
                <Link to={`/questions?module=${encodeURIComponent(question.moduleKey)}`}>
                  练习 {question.module} 模块
                </Link>
              </Button>
            </div>
          </>
        ) : (
          <EmptyState
            className="border-0 py-6"
            title="还没有学习记录"
            description="从今日推荐开始第一道题吧。"
            action={
              <Button variant="primary" asChild>
                <Link to={dailyPath}>开始练习</Link>
              </Button>
            }
          />
        )}
      </div>
      <div className="flex flex-col border-t border-line bg-subtle/60 p-6 md:border-t-0 md:border-l">
        <p className="text-xs text-fg-subtle">今日目标</p>
        <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums">
          {Math.min(todayCount, dailyGoal)}
          <span className="ml-1 text-md font-normal tracking-normal text-fg-subtle">
            / {dailyGoal}
          </span>
        </p>
        <StepProgress steps={steps} className="mt-3" label="今日目标进度" />
        <p className="mt-3 text-sm text-fg-muted">
          {remaining === 0
            ? '今日目标已完成，继续保持。'
            : `还差 ${remaining} 道，约 ${estimateMinutes(remaining)} 分钟。`}
        </p>
        {masteredThisWeek > 0 ? (
          <p className="mt-auto pt-4 text-xs text-success">本周新掌握 {masteredThisWeek} 道</p>
        ) : null}
      </div>
    </Box>
  )
}

const HEAT_BG = [
  'bg-[var(--ds-heat-0)]',
  'bg-[var(--ds-heat-1)]',
  'bg-[var(--ds-heat-2)]',
  'bg-[var(--ds-heat-3)]',
  'bg-[var(--ds-heat-4)]',
]

function ActivityHeatmap({ days }: { days: ActivityDay[] }) {
  const activeDays = days.filter((d) => d.count > 0).length
  const total = days.reduce((sum, d) => sum + d.count, 0)
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px] [grid-auto-columns:minmax(0,1fr)]">
        {days.map((day) => (
          <span
            key={day.date}
            title={`${day.date} · ${day.count} 次`}
            className={cn('aspect-square rounded-[2px]', HEAT_BG[day.level])}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-fg-subtle">
        <span className="tabular-nums">
          {activeDays} 天 · {total} 次标记或笔记
        </span>
        <span className="flex items-center gap-1">
          少
          {HEAT_BG.map((bg) => (
            <span key={bg} className={cn('size-2.5 rounded-[2px]', bg)} />
          ))}
          多
        </span>
      </div>
    </div>
  )
}

function ModuleList({ modules }: { modules: ModuleProgress[] }) {
  return (
    <div className="flex flex-col">
      {modules.map((m) => (
        <Link
          key={m.moduleKey}
          to={`/questions?module=${encodeURIComponent(m.moduleKey)}`}
          className="-mx-2 grid grid-cols-[minmax(0,120px)_1fr_48px] items-center gap-3 rounded-md px-2 py-[7px] text-sm transition-colors hover:bg-subtle"
        >
          <span className="flex min-w-0 items-center gap-2">
            <ModuleMark moduleKey={m.moduleKey} />
            <span className="truncate text-fg">{m.module}</span>
          </span>
          <Progress
            size="xs"
            max={m.total}
            label={`${m.module} 进度`}
            segments={[
              { value: m.mastered, tone: 'success' },
              { value: m.review, tone: 'warning' },
            ]}
          />
          <span className="text-right text-xs tabular-nums text-fg-subtle">
            {m.mastered}/{m.total}
          </span>
        </Link>
      ))}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80" />
      <div className="grid grid-cols-2 gap-3 pt-2 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[74px] rounded-card" />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-80 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { allQuestions, loading, initializing, getDailyIds } = useQuestions()
  const records = useStudyState((s) => s.records)
  const dailyGoal = useStudyState((s) => s.dailyGoal)
  const todayCount = useStudyState((s) => s.streak.todayCount)
  const user = useAuthState((s) => s.user)
  const openSettings = useUIState((s) => s.openSettings)
  const hasDisabledBanks = useLibraryState((s) => s.banks.some((bank) => !bank.enabled))
  const notes = useNotes()
  const navigate = useNavigate()
  const [now] = useState(() => Date.now())

  // The library already leaves out disabled banks and orders questions by module.
  const visibleQuestions = allQuestions
  const modules = useMemo(
    () => moduleProgress(visibleQuestions, records),
    [visibleQuestions, records],
  )
  const visibleIds = useMemo(() => visibleQuestions.map((q) => q.id), [visibleQuestions])
  const questionById = useMemo(
    () => new Map(visibleQuestions.map((q) => [q.id, q])),
    [visibleQuestions],
  )

  const [dailyIds, setDailyIds] = useState<string[]>([])
  useEffect(() => {
    if (visibleIds.length === 0) {
      setDailyIds([])
      return
    }
    let cancelled = false
    const recordMap = Object.fromEntries(
      Object.values(records).map((r) => [
        r.questionId,
        { status: r.status, lastUpdated: r.lastUpdated },
      ]),
    )
    void getDailyIds(recordMap, dailyGoal, visibleIds).then((ids) => !cancelled && setDailyIds(ids))
    return () => {
      cancelled = true
    }
  }, [visibleIds, records, dailyGoal, getDailyIds])

  const counts = useMemo(
    () => progressCounts(visibleQuestions, records, now),
    [visibleQuestions, records, now],
  )
  const activity = useMemo(() => activityCalendar(records, notes, now), [records, notes, now])
  const recentNotes = useMemo(
    () =>
      notes
        .filter((note) => note.content.trim() && questionById.has(note.questionId))
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 3),
    [notes, questionById],
  )
  const dailyQuestions = dailyIds.flatMap((id) => questionById.get(id) ?? [])
  const lastStudied = lastStudiedQuestion(visibleQuestions, records) ?? dailyQuestions[0]
  const dailyPath =
    dailyIds.length > 0 ? createPracticeSessionPath(dailyIds[0], dailyIds) : '/practice'
  const randomQuestion = () => {
    const unmastered = visibleQuestions.filter((q) => records[q.id]?.status !== 'mastered')
    const pool = unmastered.length > 0 ? unmastered : visibleQuestions
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (pick) navigate(`/questions/${pick.id}`)
  }

  const name = user?.name ?? user?.login
  const title = `${greeting(new Date(now).getHours())}${name ? `，${name}` : ''}`
  const description =
    counts.review > 0
      ? `有 ${counts.review} 道题待复习，今日推荐 ${dailyQuestions.length} 道，约 ${estimateMinutes(dailyQuestions.length)} 分钟。`
      : `共 ${counts.total} 道题，已掌握 ${counts.mastered} 道。今天从推荐的 ${dailyQuestions.length} 道题开始吧。`

  const allHidden = !loading && allQuestions.length === 0 && hasDisabledBanks
  const hasNoQuestions = !loading && !initializing && allQuestions.length === 0 && !allHidden

  const noteCount = notes.filter((n) => n.content.trim()).length
  const masteredPct = counts.total > 0 ? Math.round((counts.mastered / counts.total) * 100) : 0

  return (
    <Page>
      {initializing ? (
        <DashboardSkeleton />
      ) : hasNoQuestions ? (
        <EmptyState
          icon={<Download />}
          title="题库为空"
          description="导入题库文件后即可开始练习。"
          action={
            <Button variant="primary" asChild>
              <Link to="/import">前往导入</Link>
            </Button>
          }
        />
      ) : allHidden ? (
        <EmptyState
          icon={<EyeOff />}
          title="所有题库都已隐藏"
          description="在设置的「偏好 → 题库」中重新启用需要练习的题库。"
          action={<Button onClick={() => openSettings('study')}>打开设置</Button>}
        />
      ) : (
        <>
          <PageTitle
            title={title}
            description={description}
            actions={
              <>
                <Button onClick={randomQuestion}>
                  <Shuffle />
                  随机一题
                </Button>
                <Button variant="primary" asChild>
                  <Link to={dailyPath} onPointerEnter={() => preloadPath(dailyPath)}>
                    <Play />
                    开始今日练习
                  </Link>
                </Button>
              </>
            }
          />

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard icon={<BookOpen />} label="题目总数" value={counts.total} />
            <StatCard
              icon={<Check />}
              tone="success"
              label="已掌握"
              value={counts.mastered}
              hint={counts.total > 0 ? `占比 ${masteredPct}%` : undefined}
            />
            <StatCard
              icon={<RotateCcw />}
              tone="warning"
              label="待复习"
              value={counts.review}
              hint={counts.review > 0 ? '优先复习这些题' : '暂无堆积'}
            />
            <StatCard
              icon={<Hourglass />}
              tone="accent"
              label="预计完成"
              value={Math.ceil((counts.total - counts.mastered) / Math.max(1, dailyGoal))}
              unit="天"
              hint={`每天 ${dailyGoal} 题`}
            />
          </div>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex min-w-0 flex-col gap-4">
              <ContinueCard
                question={lastStudied}
                status={
                  lastStudied ? (records[lastStudied.id]?.status ?? 'unlearned') : 'unlearned'
                }
                dailyPath={dailyPath}
                todayCount={todayCount}
                dailyGoal={dailyGoal}
                masteredThisWeek={counts.masteredThisWeek}
              />

              <Box className="overflow-hidden">
                <BoxHeader
                  className="px-5 pt-5 pb-3"
                  title="今日推荐"
                  description="优先待复习，其次未学的高频题"
                />
                {dailyQuestions.length === 0 ? (
                  <div className="px-5 pt-4 pb-10 text-center text-sm text-fg-subtle">
                    今天没有推荐的题目了。
                  </div>
                ) : (
                  <div className="divide-y divide-line border-t border-line">
                    {dailyQuestions.map((question) => {
                      const status = records[question.id]?.status ?? 'unlearned'
                      return (
                        <Link
                          key={question.id}
                          to={createPracticeSessionPath(question.id, dailyIds)}
                          className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-subtle sm:grid-cols-[auto_1fr_120px_56px]"
                        >
                          <StatusDot tone={STATUS_TONE[status]} />
                          <span className="truncate text-fg">{question.question}</span>
                          <span className="hidden min-w-0 items-center gap-1.5 text-xs text-fg-subtle sm:flex">
                            <ModuleDot moduleKey={question.moduleKey} />
                            <span className="truncate">
                              {question.module} · {DIFFICULTY_LABELS[question.difficulty]}
                            </span>
                          </span>
                          <span className="text-right text-xs text-fg-muted">
                            {STATUS_TEXT[status]}
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </Box>

              <Box padding="md">
                <BoxHeader
                  title="最近笔记"
                  description={noteCount > 0 ? `共 ${noteCount} 条` : '记录后的题目会在这里出现'}
                />
                {recentNotes.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {recentNotes.map((note) => {
                      const question = questionById.get(note.questionId)
                      return (
                        <Link
                          key={note.questionId}
                          to={`/questions/${note.questionId}`}
                          className="rounded-xl border border-line bg-subtle/60 p-3.5 transition-colors hover:border-line-strong hover:bg-subtle"
                        >
                          <p className="line-clamp-2 text-sm font-medium text-fg">
                            {question?.question}
                          </p>
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-fg-muted">
                            {note.content.replace(/[#>*`_-]/g, '').slice(0, 120)}
                          </p>
                        </Link>
                      )
                    })}
                  </div>
                ) : (
                  <p className="mt-4 flex items-center gap-1.5 rounded-xl border border-dashed border-line bg-subtle/60 px-4 py-3.5 text-xs text-fg-subtle">
                    <FileText className="size-3.5" />
                    在题目页按 <Kbd>N</Kbd> 打开笔记，复盘内容会汇总到这里。
                  </p>
                )}
              </Box>
            </div>

            <div className="flex min-w-0 flex-col gap-4">
              <Box padding="md">
                <BoxHeader title="总体进度" />
                <div className="mt-4 flex items-center gap-6">
                  <div className="relative grid shrink-0 place-items-center">
                    <ProgressRing
                      value={counts.mastered}
                      max={Math.max(1, counts.total)}
                      size={104}
                      stroke={10}
                      indicatorClassName="stroke-success"
                    />
                    <div className="absolute text-center">
                      <div className="text-xl leading-6 font-bold tabular-nums">{masteredPct}%</div>
                      <div className="text-2xs text-fg-subtle">已掌握</div>
                    </div>
                  </div>
                  <dl className="flex flex-1 flex-col gap-2.5 text-sm">
                    {(
                      [
                        ['已掌握', counts.mastered, 'success'],
                        ['待复习', counts.review, 'warning'],
                        ['未学习', counts.unlearned, 'neutral'],
                      ] as const
                    ).map(([label, value, tone]) => (
                      <div key={label} className="flex items-center gap-2">
                        <StatusDot tone={tone} />
                        <dt className="text-fg-muted">{label}</dt>
                        <dd className="ml-auto font-semibold tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </Box>

              <Box padding="md">
                <BoxHeader
                  title="模块进度"
                  action={
                    <Link
                      to="/questions"
                      className="text-sm text-accent transition-colors hover:text-accent-hover"
                    >
                      查看全部
                    </Link>
                  }
                />
                <div className="mt-3">
                  <ModuleList modules={modules.slice(0, 8)} />
                </div>
              </Box>

              <Box padding="md">
                <BoxHeader
                  title="活跃度"
                  action={<span className="text-xs text-fg-subtle">近 6 个月</span>}
                />
                <div className="mt-4">
                  <ActivityHeatmap days={activity} />
                </div>
              </Box>
            </div>
          </div>
        </>
      )}
    </Page>
  )
}
