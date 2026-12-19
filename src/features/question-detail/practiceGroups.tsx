import { ArrowRight, ChevronDown, CircleCheck, List, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { ModuleMark } from '@/components/ModuleMark'
import { type CategoryMap, getCategoryMap } from '@/lib/db'
import { filterVisibleQuestions, getHiddenModules } from '@/lib/questionVisibility'
import { useStudyState } from '@/store/useStudyStore'
import type { Question } from '@/types'
import { Button, Dialog, DialogContent, Input, Progress, Select, StepProgress } from '@/ui'
import { MASTERY_OPTIONS } from './mastery'
import { practiceGroups } from './practiceRound'
import type { PracticeRound } from './usePracticeRound'

export const HISTORY_PATH = '/questions?status=review,mastered&sort=recent'

export function PracticeMark({ module }: { module: string }) {
  return module === 'JS基础' ? (
    <span
      aria-hidden
      className="practice-js flex size-[31px] shrink-0 items-end justify-end rounded-[7px] p-1 text-lg font-extrabold leading-none tracking-tight"
    >
      JS
    </span>
  ) : (
    <ModuleMark module={module} size="lg" />
  )
}

function GroupPicker({ bank, round }: { bank: Question[]; round: PracticeRound }) {
  const hidden = useStudyState((s) => s.hiddenCategories)
  const records = useStudyState((s) => s.records)
  const [categories, setCategories] = useState<CategoryMap | null>(null)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')
  useEffect(() => {
    void getCategoryMap()
      .then(setCategories)
      .catch(() => setError(true))
  }, [])
  const groups = useMemo(() => {
    if (!categories) return []
    const visible = filterVisibleQuestions(bank, getHiddenModules(categories, hidden))
    return practiceGroups(visible)
  }, [bank, categories, hidden])
  const matches = groups.filter(({ module }) =>
    module.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-elevated pb-3">
        <Input
          type="search"
          leading={<Search />}
          aria-label="搜索模块"
          placeholder="搜索模块"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1"
        />
        <Button variant="ghost" asChild>
          <Link to="/practice">
            自由组题
            <ArrowRight />
          </Link>
        </Button>
      </div>
      {error && <p role="alert">练习组加载失败，请稍后重试。</p>}
      {categories && !matches.length && (
        <p className="py-8 text-center text-fg-muted">没有匹配的练习组</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {matches.map(({ module, number, questions }) => {
          const active =
            questions.length === round.ids.length &&
            questions.every((q, i) => q.id === round.ids[i])
          const count = questions.filter(
            (q) => records[q.id] && records[q.id].status !== 'unlearned',
          ).length
          return (
            <Button
              key={questions[0].id}
              className="h-auto min-w-0 justify-start gap-2 px-2 py-2.5 text-left sm:px-3"
              onClick={() => round.restart(questions.map((q) => q.id))}
              aria-current={active ? 'true' : undefined}
              disabled={round.busy}
            >
              <PracticeMark module={module} />
              <span className="min-w-0">
                <span className="block truncate" title={module}>
                  {module}
                </span>
                <span className="mt-0.5 block text-2xs font-normal whitespace-normal text-fg-muted sm:text-xs">
                  第 {number} 组 · 已练 {count}/{questions.length}
                </span>
              </span>
            </Button>
          )
        })}
      </div>
    </>
  )
}

interface ListProps {
  round: PracticeRound
  current: string
  onNavigate: (id: string) => void
}

// A practice session can contain the entire bank. Keep the keyboard tab order
// and the number of rows rendered per question bounded.
const PAGE_SIZE = 50

function QuestionList({ round, current, onNavigate }: ListProps) {
  const list = useRef<HTMLDivElement>(null)
  const { questions, marks, busy, ids } = round
  const [page, setPage] = useState(() => Math.floor(ids.indexOf(current) / PAGE_SIZE))
  const start = page * PAGE_SIZE
  useEffect(() => {
    const container = list.current
    const item = container?.querySelector<HTMLElement>('[aria-current="step"]')
    if (item && container)
      container.scrollTop = Math.max(0, item.offsetTop - container.clientHeight / 2)
  }, [])

  return (
    <>
      {questions.length > PAGE_SIZE && (
        <Select
          label="选择题号范围"
          prefix="题号"
          className="mb-3 shrink-0"
          value={String(page)}
          onValueChange={(value) => setPage(Number(value))}
          options={Array.from({ length: Math.ceil(questions.length / PAGE_SIZE) }, (_, index) => ({
            value: String(index),
            label: `${index * PAGE_SIZE + 1} – ${Math.min((index + 1) * PAGE_SIZE, questions.length)}`,
          }))}
        />
      )}
      <div
        key={page}
        className="practice-list relative grid min-h-0 grid-cols-[minmax(0,1fr)] gap-1 overflow-y-auto overscroll-contain p-1"
        ref={list}
      >
        {questions.slice(start, start + PAGE_SIZE).map((question, offset) => {
          const index = start + offset
          const { id, question: title } = question
          const key = marks.get(id)?.key
          const grade = MASTERY_OPTIONS.find((option) => option.key === key)
          return (
            <Button
              key={id}
              variant="ghost"
              disabled={busy}
              className="h-[42px] min-w-0 justify-start gap-3.5 rounded-[11px] text-left text-base font-normal"
              title={title}
              aria-label={`第 ${index + 1} 题，${title}，${grade?.label ?? '未自评'}`}
              aria-current={id === current ? 'step' : undefined}
              onClick={() => onNavigate(id)}
            >
              <span
                className="inline-flex min-w-[19px] shrink-0 justify-center font-mono text-sm"
                data-grade={key}
              >
                {grade ? <CircleCheck /> : String(index + 1).padStart(2, '0')}
              </span>
              <span className="truncate">{title}</span>
            </Button>
          )
        })}
      </div>
    </>
  )
}

export function PracticeGroups({
  round,
  current,
  bank,
  onNavigate,
  returnTo,
}: ListProps & { bank: Question[]; returnTo: string }) {
  const [dialog, setDialog] = useState<'list' | 'groups' | null>(null)
  const { ids, marks, finished, stats } = round
  const count = (
    <span className="font-mono text-sm font-medium text-fg-muted">
      {marks.size} / {ids.length}
    </span>
  )
  const swap = (
    <Button
      size="sm"
      className="h-9 px-1.5 text-sm"
      variant="ghost"
      onClick={() => setDialog('groups')}
    >
      <RefreshCw />
      换一组
    </Button>
  )
  const list = (
    <QuestionList
      round={round}
      current={current}
      onNavigate={(id) => {
        setDialog(null)
        if (current !== id) onNavigate(id)
      }}
    />
  )

  return (
    <>
      <div className="practice-mobile-list">
        <Button
          variant="ghost"
          className="h-10 px-1 text-md font-semibold text-fg"
          onClick={() => setDialog('list')}
        >
          <List />
          本组练习{count}
          <ChevronDown />
        </Button>
      </div>
      <aside className="practice-sidebar" aria-label="本组练习">
        <div className="flex items-center justify-between">
          <h2 className="flex items-baseline gap-3 text-xl font-bold tracking-tight">
            本组练习{count}
          </h2>
          {swap}
        </div>
        {ids.length <= 30 ? (
          <StepProgress
            label="本组练习进度"
            className="practice-steps"
            steps={ids.map((id) =>
              marks.has(id) ? 'success' : id === current ? 'current' : 'todo',
            )}
          />
        ) : (
          <Progress value={marks.size} max={ids.length} label="本组练习进度" className="my-4" />
        )}
        {list}
      </aside>
      <Dialog
        open={Boolean(dialog || finished)}
        onOpenChange={(open) => {
          if (!open) {
            setDialog(null)
            round.setFinished(false)
          }
        }}
      >
        <DialogContent
          className="practice-dialog"
          title={dialog === 'groups' ? '选择练习组' : dialog === 'list' ? '本组练习' : '本组已完成'}
        >
          {dialog === 'groups' ? (
            <GroupPicker bank={bank} round={round} />
          ) : dialog === 'list' ? (
            <>
              <div className="mb-2 flex items-center justify-between">
                {count}
                {swap}
              </div>
              {list}
            </>
          ) : (
            <>
              <div className="grid place-items-center gap-4 py-10 text-center sm:py-16">
                <BrandMark className="size-12 -rotate-6" />
                <p className="text-xl font-semibold">
                  掌握了 {stats.mastered} / {stats.total} 题
                </p>
                <p className="text-base text-fg-muted">
                  {stats.review ? `还有 ${stats.review} 题，明天再练。` : '这一组全部掌握了。'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button variant="ghost" disabled={round.busy} onClick={round.undo}>
                  撤销上次自评
                </Button>
                <div className="flex flex-wrap gap-2">
                  {stats.retryIds.length > 0 && (
                    <Button disabled={round.busy} onClick={() => round.restart(stats.retryIds)}>
                      重练 {stats.retryIds.length} 题
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    disabled={round.busy}
                    onClick={() => setDialog('groups')}
                  >
                    换一组
                  </Button>
                </div>
              </div>
              <Button variant="ghost" asChild className="mt-2">
                <Link to={HISTORY_PATH} state={{ returnTo }}>
                  查看记录
                  <ArrowRight />
                </Link>
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
