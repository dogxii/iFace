import { ArrowUpDown, FileText, LayoutGrid, Play, Search, SearchX, Star, X } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ModuleMark } from '@/components/ModuleMark'
import { dataSource } from '@/data/source'
import { useQuestions } from '@/hooks/useQuestions'
import { type BankGroup, groupByBank } from '@/lib/libraryGroups'
import { createPracticeSessionPath } from '@/lib/practiceSession'
import { useLibraryState } from '@/store/useLibraryStore'
import { useStudyState } from '@/store/useStudyStore'
import {
  DIFFICULTY_LABELS,
  type Difficulty,
  type Question,
  type QuestionNote,
  type StudyStatus,
} from '@/types'
import {
  Box,
  Button,
  cn,
  EmptyState,
  FluidHover,
  Input,
  Kbd,
  Page,
  PageTitle,
  Select,
  Skeleton,
  StatusDot,
  type StatusTone,
  Tooltip,
} from '@/ui'
import {
  buildListParams,
  hasActiveFilters,
  type ListQuery,
  parseListQuery,
  relativeTime,
  resolveModuleParams,
  runListQuery,
  SORT_OPTIONS,
  type SortValue,
} from './listQuery'

const PAGE_SIZE = 30
const STATUS_LABEL: Record<StudyStatus, string> = {
  mastered: '已掌握',
  review: '待复习',
  unlearned: '未学习',
}

function isTyping(): boolean {
  const el = document.activeElement as HTMLElement | null
  return Boolean(
    el?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName ?? ''),
  )
}

function useQuestionMeta() {
  const [notes, setNotes] = useState<Map<string, QuestionNote>>(new Map())
  const [starred, setStarred] = useState<Set<string>>(new Set())

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [noteList, starredIds] = await Promise.all([
        dataSource()
          .notes.list()
          .catch(() => []),
        dataSource()
          .flags.starredIds()
          .catch(() => []),
      ])
      if (cancelled) return
      setNotes(new Map(noteList.filter((n) => n.content.trim()).map((n) => [n.questionId, n])))
      setStarred(new Set(starredIds))
    }
    void load()
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      window.removeEventListener('focus', load)
    }
  }, [])

  const toggleStar = useCallback((questionId: string) => {
    setStarred((prev) => {
      const next = new Set(prev)
      const value = !next.has(questionId)
      if (value) next.add(questionId)
      else next.delete(questionId)
      void dataSource().flags.setStarred(questionId, value)
      return next
    })
  }, [])

  return { notes, starred, toggleStar }
}

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const k = keyword.trim()
  if (!k) return text
  const index = text.toLowerCase().indexOf(k.toLowerCase())
  if (index === -1) return text
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-[3px] bg-accent-subtle px-0.5 text-inherit">
        {text.slice(index, index + k.length)}
      </mark>
      {text.slice(index + k.length)}
    </>
  )
}

function CategoryPanel({
  groups,
  query,
  counts,
  onSelect,
}: {
  groups: BankGroup[]
  query: ListQuery
  counts: { all: number; starred: number; notes: number }
  onSelect: (patch: Partial<ListQuery>) => void
}) {
  const single = query.modules.length === 1 ? query.modules[0] : null
  const allActive = query.modules.length === 0 && !query.starredOnly && !query.notesOnly
  // The gliding highlight rests on one row; other toggled rows keep a static fill.
  const restKey =
    single ?? (query.starredOnly ? 'starred' : query.notesOnly ? 'notes' : allActive ? 'all' : '')
  const item = (
    key: string,
    active: boolean,
    icon: ReactNode,
    label: ReactNode,
    count: ReactNode,
    onClick: () => void,
  ) => (
    <button
      key={key}
      type="button"
      data-fluid-item
      data-value={key}
      onClick={onClick}
      aria-current={active || undefined}
      className={cn(
        'relative flex h-[30px] w-full items-center gap-2.5 rounded-md px-2 text-left text-sm text-fg-muted transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring',
        active && 'font-medium text-fg',
        active && key !== restKey && 'bg-muted',
      )}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="text-xs font-normal tabular-nums text-fg-subtle">{count}</span>
    </button>
  )

  return (
    <nav aria-label="题库分类">
      <FluidHover activeValue={restKey || undefined} highlightClassName="rounded-md">
        {item(
          'all',
          allActive,
          <LayoutGrid className="size-4 text-fg-subtle" />,
          '全部题目',
          counts.all,
          () => onSelect({ modules: [], starredOnly: false, notesOnly: false }),
        )}
        {item(
          'starred',
          query.starredOnly,
          <Star className="size-4 text-fg-subtle" />,
          '重点题',
          counts.starred,
          () => onSelect({ starredOnly: !query.starredOnly }),
        )}
        {item(
          'notes',
          query.notesOnly,
          <FileText className="size-4 text-fg-subtle" />,
          '有笔记',
          counts.notes,
          () => onSelect({ notesOnly: !query.notesOnly }),
        )}
        {groups.map((group) => {
          const total = group.modules.reduce((sum, m) => sum + m.total, 0)
          const mastered = group.modules.reduce((sum, m) => sum + m.mastered, 0)
          return (
            <div key={group.bankId} className="mt-4">
              <div className="flex justify-between px-2 pb-1 text-xs text-fg-subtle">
                <span>{group.name}</span>
                <span className="tabular-nums">
                  {mastered} / {total}
                </span>
              </div>
              {group.modules.map((m) =>
                item(
                  m.moduleKey,
                  single === m.moduleKey,
                  <ModuleMark moduleKey={m.moduleKey} size="sm" />,
                  m.module,
                  m.mastered > 0 ? `${m.mastered}/${m.total}` : m.total,
                  () => onSelect({ modules: single === m.moduleKey ? [] : [m.moduleKey] }),
                ),
              )}
            </div>
          )
        })}
      </FluidHover>
    </nav>
  )
}

function ScopeStat({ tone, label, value }: { tone: StatusTone; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <StatusDot tone={tone} />
      {label} <span className="text-fg tabular-nums">{value}</span>
    </span>
  )
}

const STATUS_TONE: Record<StudyStatus, StatusTone> = {
  mastered: 'success',
  review: 'warning',
  unlearned: 'neutral',
}

/** One row of the list: title, one line of gray metadata, quiet note / star affordances. */
function QuestionRow({
  question,
  status,
  lastUpdated,
  noteHit,
  hasNote,
  starred,
  keyword,
  now,
  onToggleStar,
}: {
  question: Question
  status: StudyStatus
  lastUpdated?: number
  noteHit?: string
  hasNote: boolean
  starred: boolean
  keyword: string
  now: number
  onToggleStar: () => void
}) {
  return (
    <div className="group/row relative flex items-start gap-3 pl-4 transition-colors duration-100 hover:bg-muted/60">
      <span className="flex h-[52px] shrink-0 items-center self-start">
        <StatusDot tone={STATUS_TONE[status]} size={8} label={STATUS_LABEL[status]} />
      </span>
      <div className="flex min-w-0 flex-1 items-start gap-3 py-3.5 pr-3 shadow-[inset_0_-0.5px_0_var(--ds-border)] group-last/row:shadow-none">
        <div className="min-w-0 flex-1">
          <Link
            to={`/questions/${question.id}${noteHit ? '?note=1' : ''}`}
            className="line-clamp-2 text-md leading-6 font-medium text-fg outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            <Highlight text={question.question} keyword={keyword} />
          </Link>
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-fg-subtle">
            <span className="min-w-0 truncate">
              {question.module} · {DIFFICULTY_LABELS[question.difficulty]}
              {noteHit ? null : (
                <span className="max-sm:hidden">
                  {question.tags
                    .slice(0, 3)
                    .map((tag) => ` · ${tag}`)
                    .join('')}
                </span>
              )}
            </span>
            {noteHit ? (
              <span className="inline-flex min-w-0 items-center gap-1 text-fg-muted">
                <FileText className="size-3 shrink-0" />
                <span className="truncate">
                  笔记命中：
                  <Highlight text={noteHit} keyword={keyword} />
                </span>
              </span>
            ) : null}
            {lastUpdated ? (
              <span className="ml-auto hidden shrink-0 pl-3 text-xs sm:inline">
                {relativeTime(lastUpdated, now)}
              </span>
            ) : null}
          </div>
        </div>
        <div className="relative z-10 -my-0.5 flex shrink-0 items-center gap-0.5">
          {hasNote ? (
            <Tooltip content="有笔记">
              <span role="img" aria-label="有笔记" className="grid size-7 place-items-center">
                <FileText className="size-4 text-fg-subtle" />
              </span>
            </Tooltip>
          ) : null}
          <Tooltip content={starred ? '取消重点' : '标为重点'}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={starred ? '取消重点' : '标为重点'}
              aria-pressed={starred}
              onClick={onToggleStar}
              className={cn(
                'text-fg-subtle',
                starred
                  ? 'text-fg-muted'
                  : 'opacity-60 focus-visible:opacity-100 md:opacity-0 md:group-hover/row:opacity-100',
              )}
            >
              <Star className={cn(starred && 'fill-current')} />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}

function ListSkeleton() {
  return (
    <Box className="overflow-hidden">
      {Array.from({ length: 8 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder rows
        <div key={i} className="flex items-start gap-3 px-4 py-4">
          <Skeleton className="mt-1.5 size-2 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </Box>
  )
}

/** A toggle chip in the filter rail: gray until picked, then accent. */
function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'bg-accent-subtle text-accent'
          : 'bg-muted text-fg-muted hover:bg-muted-hover hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

function RailHeading({ children }: { children: ReactNode }) {
  return <div className="mb-2 px-2 text-xs font-medium text-fg-subtle">{children}</div>
}

/** Rows loaded per history entry (in memory, for back navigation). */
const loadedPages = new Map<string, number>()

/** Loads the next page when it scrolls into view; also a plain button for keyboard users. */
function LoadMore({ onLoad }: { onLoad: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const latest = useRef(onLoad)
  latest.current = onLoad
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && latest.current(),
      { rootMargin: '600px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <Button ref={ref} onClick={onLoad}>
      加载更多
    </Button>
  )
}

export default function QuestionListPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseListQuery(params), [params])
  const { allQuestions, initializing } = useQuestions()
  const records = useStudyState((s) => s.records)
  const banks = useLibraryState((s) => s.banks)
  const libraryModules = useLibraryState((s) => s.modules)
  const libraryLoaded = useLibraryState((s) => s.loaded)
  const { notes, starred, toggleStar } = useQuestionMeta()
  const location = useLocation()
  // Remember how many rows were loaded on this history entry, so back from a question restores
  // the same list (and ScrollManager can put you back where you were).
  const [page, setPage] = useState(() => loadedPages.get(location.key) ?? 1)
  useEffect(() => {
    loadedPages.set(location.key, page)
  }, [location.key, page])
  const [now] = useState(() => Date.now())
  const [searchText, setSearchText] = useState(query.search)
  const searchRef = useRef<HTMLInputElement>(null)

  // Pre-2.0 links name modules (`?module=React`); rewrite them to module keys once loaded.
  useEffect(() => {
    if (!libraryLoaded) return
    const modules = resolveModuleParams(query.modules, libraryModules)
    if (modules) {
      setParams(buildListParams({ ...parseListQuery(params), modules }), { replace: true })
    }
  }, [libraryLoaded, libraryModules, query.modules, params, setParams])

  const update = useCallback(
    (patch: Partial<ListQuery>) => {
      setPage(1)
      setParams(buildListParams({ ...parseListQuery(params), ...patch }), { replace: true })
    },
    [params, setParams],
  )

  // Debounce typing into the URL; keep the box in sync when the URL changes elsewhere.
  useEffect(() => {
    if (searchText === query.search) return
    const t = setTimeout(() => update({ search: searchText }), 250)
    return () => clearTimeout(t)
  }, [searchText, query.search, update])
  useEffect(
    () =>
      setSearchText((current) => (current.trim() === query.search.trim() ? current : query.search)),
    [query.search],
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping()) return
      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        update({ notesOnly: !query.notesOnly })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [update, query.notesOnly])

  const visibleQuestions = allQuestions
  const moduleName = (key: string) => libraryModules.get(key)?.name ?? key

  const groups = useMemo(
    () => groupByBank(visibleQuestions, banks, records),
    [visibleQuestions, banks, records],
  )

  const result = useMemo(
    () => runListQuery(visibleQuestions, query, { records, notes, starred }),
    [visibleQuestions, query, records, notes, starred],
  )
  const shown = result.questions.slice(0, page * PAGE_SIZE)

  const scope = useMemo(() => {
    const inScope = visibleQuestions.filter(
      (q) => query.modules.length === 0 || query.modules.includes(q.moduleKey),
    )
    let mastered = 0
    let review = 0
    for (const q of inScope) {
      const s = records[q.id]?.status
      if (s === 'mastered') mastered++
      else if (s === 'review') review++
    }
    return { total: inScope.length, mastered, review }
  }, [visibleQuestions, query.modules, records])

  const title =
    query.modules.length === 1
      ? moduleName(query.modules[0])
      : query.modules.length > 1
        ? `${query.modules.length} 个模块`
        : query.starredOnly
          ? '重点题'
          : query.notesOnly
            ? '有笔记的题'
            : '全部题目'

  const practice = () => {
    const ids = result.questions.map((q) => q.id)
    if (ids.length > 0) navigate(createPracticeSessionPath(ids[0], ids))
  }

  const chips: { key: string; label: string; clear: Partial<ListQuery> }[] = [
    ...(query.modules.length > 1
      ? [
          {
            key: 'm',
            label: `模块：${query.modules.map(moduleName).join('、')}`,
            clear: { modules: [] },
          },
        ]
      : []),
    ...(query.statuses.length > 0
      ? [
          {
            key: 's',
            label: `状态：${query.statuses.map((s) => STATUS_LABEL[s]).join('、')}`,
            clear: { statuses: [] },
          },
        ]
      : []),
    ...(query.difficulties.length > 0
      ? [
          {
            key: 'd',
            label: `难度：${query.difficulties.map((d) => DIFFICULTY_LABELS[d]).join('、')}`,
            clear: { difficulties: [] },
          },
        ]
      : []),
    ...(query.search.trim()
      ? [{ key: 'q', label: `搜索：${query.search.trim()}`, clear: { search: '' } }]
      : []),
  ]

  const statusValue =
    query.statuses.length === 1
      ? query.statuses[0]
      : query.statuses.length === 2 && !query.statuses.includes('mastered')
        ? 'unmastered'
        : 'all'
  const difficultyValue = query.difficulties.length === 1 ? String(query.difficulties[0]) : 'all'

  const clearAll = () => {
    setSearchText('')
    update({
      modules: [],
      statuses: [],
      difficulties: [],
      starredOnly: false,
      notesOnly: false,
      search: '',
    })
  }

  return (
    <Page>
      <PageTitle
        title={
          query.modules.length === 1 ? (
            <span className="flex items-center gap-2.5">
              <ModuleMark moduleKey={query.modules[0]} size="lg" />
              {title}
            </span>
          ) : (
            title
          )
        }
        back={
          query.modules.length > 0
            ? { label: '全部题目', onClick: () => update({ modules: [] }) }
            : undefined
        }
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>共 {scope.total} 道题</span>
            <ScopeStat tone="success" label="已掌握" value={scope.mastered} />
            <ScopeStat tone="warning" label="待复习" value={scope.review} />
          </span>
        }
        actions={
          <>
            <Select
              label="排序"
              prefix={<ArrowUpDown className="size-3.5" />}
              value={query.sort}
              onValueChange={(v) => update({ sort: v as SortValue })}
              options={SORT_OPTIONS}
            />
            <Button variant="primary" onClick={practice} disabled={result.questions.length === 0}>
              <Play />
              练习当前 {result.questions.length}
            </Button>
          </>
        }
      />

      <Input
        ref={searchRef}
        size="lg"
        className="mt-5 w-full"
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setSearchText('')}
        placeholder="搜索题目、标签、模块或笔记…"
        aria-label="搜索题目"
        leading={<Search />}
        trailing={<Kbd>/</Kbd>}
      />

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[208px_minmax(0,1fr)]">
        <aside className="sticky top-17 hidden max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain pb-6 lg:block">
          <RailHeading>难度</RailHeading>
          <div className="flex flex-wrap gap-1.5 px-2">
            {([1, 2, 3] as Difficulty[]).map((d) => (
              <FilterPill
                key={d}
                active={query.difficulties.includes(d)}
                onClick={() => update({ difficulties: toggle(query.difficulties, d) })}
              >
                {DIFFICULTY_LABELS[d]}
              </FilterPill>
            ))}
          </div>
          <div className="mt-5">
            <RailHeading>学习状态</RailHeading>
          </div>
          <div className="flex flex-wrap gap-1.5 px-2">
            {(['unlearned', 'review', 'mastered'] as StudyStatus[]).map((st) => (
              <FilterPill
                key={st}
                active={query.statuses.includes(st)}
                onClick={() => update({ statuses: toggle(query.statuses, st) })}
              >
                {STATUS_LABEL[st]}
              </FilterPill>
            ))}
          </div>
          <div className="mt-5">
            <RailHeading>分类</RailHeading>
          </div>
          <CategoryPanel
            groups={groups}
            query={query}
            counts={{
              all: visibleQuestions.length,
              starred: visibleQuestions.filter((q) => starred.has(q.id)).length,
              notes: visibleQuestions.filter((q) => notes.has(q.id)).length,
            }}
            onSelect={update}
          />
        </aside>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2 lg:hidden">
            <Select
              label="模块"
              prefix="模块"
              value={query.modules.length === 1 ? query.modules[0] : 'all'}
              onValueChange={(v) => update({ modules: v === 'all' ? [] : [v] })}
              options={[
                { value: 'all', label: '全部' },
                ...groups.flatMap((g) =>
                  g.modules.map((m) => ({ value: m.moduleKey, label: m.module })),
                ),
              ]}
            />
            <Select
              label="学习状态"
              prefix="状态"
              value={statusValue}
              onValueChange={(v) =>
                update({
                  statuses:
                    v === 'all'
                      ? []
                      : v === 'unmastered'
                        ? ['unlearned', 'review']
                        : [v as StudyStatus],
                })
              }
              options={[
                { value: 'all', label: '全部' },
                { value: 'unmastered', label: '未掌握' },
                { value: 'unlearned', label: '未学习' },
                { value: 'review', label: '待复习' },
                { value: 'mastered', label: '已掌握' },
              ]}
            />
            <Select
              label="难度"
              prefix="难度"
              value={difficultyValue}
              onValueChange={(v) =>
                update({ difficulties: v === 'all' ? [] : [Number(v) as Difficulty] })
              }
              options={[
                { value: 'all', label: '全部' },
                { value: '1', label: '初级' },
                { value: '2', label: '中级' },
                { value: '3', label: '高级' },
              ]}
            />
          </div>

          {chips.length > 0 || hasActiveFilters(query) ? (
            <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-fg-subtle">
              <span className="mr-1 tabular-nums">{result.questions.length} 个结果</span>
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    if (chip.key === 'q') setSearchText('')
                    update(chip.clear)
                  }}
                  className="inline-flex h-6 items-center gap-1 rounded-md bg-muted pr-1.5 pl-2 text-fg-muted transition-colors hover:bg-muted-hover hover:text-fg"
                >
                  {chip.label}
                  <X className="size-3 text-fg-subtle" />
                </button>
              ))}
              <button type="button" className="ml-1 hover:text-fg" onClick={clearAll}>
                清除全部
              </button>
            </div>
          ) : null}

          {initializing ? (
            <ListSkeleton />
          ) : result.questions.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title={
                query.starredOnly
                  ? '还没有重点题'
                  : query.notesOnly
                    ? '还没有题目笔记'
                    : '没有匹配的题目'
              }
              description={
                query.starredOnly
                  ? '在题目页点星标，就能在这里集中复习。'
                  : query.notesOnly
                    ? '在题目页按 N 打开笔记，记录理解或保存 AI 复盘。'
                    : '换个关键词，或清除部分筛选条件。'
              }
              action={
                hasActiveFilters(query) ? <Button onClick={clearAll}>清除筛选</Button> : undefined
              }
            />
          ) : (
            <Box className="overflow-hidden">
              {shown.map((question) => (
                <QuestionRow
                  key={question.id}
                  question={question}
                  status={records[question.id]?.status ?? 'unlearned'}
                  lastUpdated={records[question.id]?.lastUpdated}
                  noteHit={result.noteHits.get(question.id)}
                  hasNote={notes.has(question.id)}
                  starred={starred.has(question.id)}
                  keyword={query.search}
                  now={now}
                  onToggleStar={() => toggleStar(question.id)}
                />
              ))}
            </Box>
          )}

          {result.questions.length > 0 ? (
            <div className="mt-4 flex items-center justify-between text-xs text-fg-subtle">
              <span className="tabular-nums">
                显示 {shown.length} / {result.questions.length}
              </span>
              {shown.length < result.questions.length ? (
                <LoadMore key={shown.length} onLoad={() => setPage((p) => p + 1)} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </Page>
  )
}
