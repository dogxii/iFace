import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Keyboard,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  Star,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ThemeButton } from '@/app/themeOptions'
import { BrandMark } from '@/components/BrandMark'
import { DifficultyBars } from '@/components/DifficultyBars'
import { PALETTE_SHORTCUT } from '@/features/command-palette/shortcut'
import { useUIState } from '@/store/useUIStore'
import { DIFFICULTY_LABELS, type Question } from '@/types'
import { Button, Dialog, DialogContent, Kbd, Tooltip } from '@/ui'
import { MASTERY_OPTIONS, masteryHint } from './mastery'
import { HISTORY_PATH, PracticeGroups, PracticeMark } from './practiceGroups'
import type { PracticeRound } from './usePracticeRound'
import './practiceDesk.css'

const SHORTCUTS = [
  ['查看参考答案或返回作答', 'Space'],
  ['输入时查看参考答案', '⌘ / Ctrl', 'Enter'],
  ['上一题 / 下一题', '←', '→'],
  ['自评并继续', '1', '2', '3'],
  ['收藏', 'S'],
  ['笔记', 'N'],
  ['AI 助手', 'A'],
  ['本模块题目', 'L'],
  ['搜索', PALETTE_SHORTCUT],
  ['快捷键', '?'],
  ['关闭弹窗或离开输入框', 'Esc'],
]

function PracticeHeader({ returnTo, onShortcuts }: { returnTo: string; onShortcuts: () => void }) {
  const setPaletteOpen = useUIState((s) => s.setPaletteOpen)
  const openSettings = useUIState((s) => s.openSettings)
  return (
    <header className="practice-header">
      <Link
        to="/"
        aria-label="iFace 概览"
        className="flex w-fit items-center gap-2.5 text-[25px] font-extrabold tracking-tighter"
      >
        <BrandMark className="size-[34px]" />
        <span>iFace</span>
      </Link>
      <nav aria-label="练习导航">
        <Link to="/practice" aria-current="page" title="练习设置">
          练习
        </Link>
        <Link to="/questions" state={{ returnTo }}>
          题库
        </Link>
        <Link to={HISTORY_PATH} state={{ returnTo }}>
          记录
        </Link>
      </nav>
      <div className="flex items-center justify-self-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="w-auto gap-2 px-1.5"
          aria-label="搜索"
          onClick={() => setPaletteOpen(true)}
        >
          <Search />
          <Kbd className="bg-transparent text-fg-muted">{PALETTE_SHORTCUT}</Kbd>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="快捷键"
          onClick={onShortcuts}
          className="practice-keys"
        >
          <Keyboard />
        </Button>
        <ThemeButton side="bottom" />
        <Button variant="ghost" size="icon" aria-label="设置" onClick={() => openSettings('study')}>
          <Settings />
        </Button>
      </div>
    </header>
  )
}

function Mascot() {
  return (
    <svg aria-hidden viewBox="0 0 130 90" className="practice-mascot">
      <defs>
        <clipPath id="practice-edge">
          <rect width="130" height="73" />
        </clipPath>
      </defs>
      <g clipPath="url(#practice-edge)">
        <g transform="rotate(8 70 53)">
          <rect x="25" y="7" width="82" height="83" rx="23" fill="#eda81a" />
          <image href="/favicon.svg" x="23" y="6" width="81" height="81" />
        </g>
      </g>
      {[13, 87].map((x) => (
        <g key={x}>
          <ellipse cx={x + 14} cy="78" rx="14" ry="7" fill="#221d1012" />
          <rect x={x} y="66" width="27" height="16" rx="8" fill="#efad22" />
          <rect x={x} y="64" width="27" height="16" rx="8" fill="#ffd044" />
        </g>
      ))}
    </svg>
  )
}

export function PracticeRating({
  round,
  questionId,
  reviewCount,
  stickyOnPhone,
}: {
  round: PracticeRound
  questionId: string
  reviewCount: number
  stickyOnPhone: boolean
}) {
  return (
    <fieldset aria-label="自评并继续下一题" className="practice-rating" data-sticky={stickyOnPhone}>
      {MASTERY_OPTIONS.map(({ key, label }) => (
        <Button
          key={key}
          variant="ghost"
          data-grade={key}
          aria-pressed={round.marks.get(questionId)?.key === key}
          disabled={round.busy}
          onClick={() => round.mark(key)}
        >
          <Kbd className="bg-canvas">{key}</Kbd>
          <span>
            {key === '3' ? '已掌握' : label}
            <small className="block text-xs font-normal text-fg-muted">
              {masteryHint(key, reviewCount)}
            </small>
          </span>
        </Button>
      ))}
    </fieldset>
  )
}

interface PracticeDeskProps {
  round: PracticeRound
  question: Question
  bank: Question[]
  starred: boolean
  hasNote: boolean
  onStar: () => void
  onModule: () => void
  answerVisible: boolean
  hasCheck: boolean
  onReveal: (view: 'answer' | 'check') => void
  onNavigate: (id: string | null) => void
  shortcutsOpen: boolean
  onShortcutsChange: (open: boolean) => void
  prevId: string | null
  nextId: string | null
  showReaderPager: boolean
  children: ReactNode
}

export function PracticeDesk({
  round,
  question,
  bank,
  starred,
  hasNote,
  onStar,
  onModule,
  answerVisible,
  hasCheck,
  onReveal,
  onNavigate,
  shortcutsOpen,
  onShortcutsChange,
  prevId,
  nextId,
  showReaderPager,
  children,
}: PracticeDeskProps) {
  const { pathname, search } = useLocation()
  const returnTo = pathname + search
  const togglePanel = useUIState((s) => s.toggleSidePanel)
  const panel = useUIState((s) => s.sidePanel)
  const title = useRef<HTMLHeadingElement>(null)
  const starLabel = starred ? '取消收藏' : '收藏'
  const position = round.ids.indexOf(question.id) + 1

  useEffect(() => {
    // Announce a question switch without grabbing the typing cursor or opening the keyboard.
    if (!document.querySelector('[role="dialog"][data-state="open"]') && !panel) {
      title.current?.focus({ preventScroll: true })
    }
  }, [panel])

  const pager = (
    <nav aria-label="题目切换" className="practice-pager">
      <Button
        size="icon-lg"
        aria-label="上一题"
        disabled={!prevId || round.busy}
        onClick={() => onNavigate(prevId)}
      >
        <ArrowLeft />
      </Button>
      <span>
        {position} / {round.ids.length}
      </span>
      <Button
        size="icon-lg"
        aria-label="下一题"
        disabled={!nextId || round.busy}
        onClick={() => onNavigate(nextId)}
      >
        <ArrowRight />
      </Button>
    </nav>
  )

  return (
    <div className="practice-focus" onClickCapture={round.dismissNotice}>
      <PracticeHeader returnTo={returnTo} onShortcuts={() => onShortcutsChange(true)} />
      <div className="practice-desk" data-reading={answerVisible}>
        <PracticeGroups
          round={round}
          current={question.id}
          bank={bank}
          onNavigate={onNavigate}
          returnTo={returnTo}
        />
        <section className="practice-paper" aria-labelledby="practice-title">
          {!answerVisible && <Mascot />}
          <div className="practice-meta">
            <Button
              variant="ghost"
              className="min-w-0 shrink gap-2.5 px-0 text-md font-semibold text-fg"
              onClick={onModule}
              aria-label={`展开${question.module}题目列表`}
              title={`展开${question.module}题目列表（L）`}
            >
              <PracticeMark module={question.module} />
              <span className="truncate">
                {question.module === 'JS基础' ? 'JS 基础' : question.module}
              </span>
            </Button>
            <span className="inline-flex shrink-0 items-center text-sm font-medium text-fg-muted">
              <DifficultyBars value={question.difficulty} />
              {DIFFICULTY_LABELS[question.difficulty]}
            </span>
            <div className="flex shrink-0 items-center">
              {!answerVisible && (
                <Tooltip content="AI 助手" shortcut="A">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="AI 助手"
                    aria-pressed={panel === 'ai'}
                    onClick={() => togglePanel('ai')}
                  >
                    <Sparkles />
                  </Button>
                </Tooltip>
              )}
              <Tooltip content={starLabel} shortcut="S">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={starLabel}
                  aria-pressed={starred}
                  onClick={onStar}
                >
                  <Star className={starred ? 'fill-amber-400 text-amber-500' : undefined} />
                </Button>
              </Tooltip>
              <Tooltip content="笔记" shortcut="N">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="笔记"
                  aria-pressed={panel === 'notes'}
                  onClick={() => togglePanel('notes')}
                >
                  <NotebookPen className={hasNote ? 'text-hue-amber' : undefined} />
                </Button>
              </Tooltip>
            </div>
          </div>
          <h1 id="practice-title" ref={title} tabIndex={-1}>
            {question.question}
          </h1>
          {answerVisible && showReaderPager && <div className="mb-5">{pager}</div>}
          {children}
          {!answerVisible && (
            <footer className="practice-actions">
              {pager}
              {hasCheck && (
                <Button
                  variant="ghost"
                  className="practice-check"
                  onClick={() => onReveal('check')}
                >
                  <ClipboardCheck />
                  小测
                </Button>
              )}
              <Button
                variant="primary"
                className="practice-reveal"
                onClick={() => onReveal('answer')}
              >
                查看参考答案<Kbd>Space</Kbd>
              </Button>
            </footer>
          )}
        </section>
      </div>
      <Dialog open={shortcutsOpen} onOpenChange={onShortcutsChange}>
        <DialogContent title="快捷键" className="practice-dialog">
          {SHORTCUTS.map(([name, ...keys]) => (
            <div key={name} className="flex items-center gap-1.5 py-2 text-base">
              <span className="mr-auto">{name}</span>
              {keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </div>
          ))}
        </DialogContent>
      </Dialog>
    </div>
  )
}
