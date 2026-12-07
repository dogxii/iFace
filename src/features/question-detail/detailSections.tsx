import { ChevronDown, ChevronRight, Eye, NotebookPen, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ModuleMark } from '@/components/ModuleMark'
import { DIFFICULTY_LABELS, type Question, type StudyStatus } from '@/types'
import { Kbd, Tag, Tooltip, Button as UIButton } from '@/ui'

export function DetailBreadcrumb({
  moduleKey,
  module,
  position,
  moduleOpen,
  onOpenModule,
}: {
  moduleKey: string
  /** Display name. */
  module: string
  /** e.g. "3 / 20" */
  position: string
  moduleOpen: boolean
  onOpenModule: () => void
}) {
  return (
    <nav aria-label="面包屑" className="flex min-w-0 items-center gap-1.5">
      <Link to="/questions" className="shrink-0 hover:text-fg">
        题库
      </Link>
      <ChevronRight className="size-3.5 shrink-0 text-fg-subtle/60" />
      <button
        type="button"
        onClick={onOpenModule}
        aria-label={`展开${module}题目列表`}
        aria-expanded={moduleOpen}
        title="展开本模块题目列表（L）"
        className="inline-flex h-7 min-w-0 items-center gap-1.5 rounded-md px-1.5 hover:bg-muted hover:text-fg"
      >
        <ModuleMark moduleKey={moduleKey} size="sm" />
        <span className="truncate">{module}</span>
        <ChevronDown className="size-3.5 shrink-0" />
      </button>
      <ChevronRight className="size-3.5 shrink-0 text-fg-subtle/60" />
      <span className="shrink-0 font-medium tabular-nums text-fg">{position}</span>
    </nav>
  )
}

/** The question card: tags, title, review count and the reveal button above the answer. */
export function QuestionIntro({
  question,
  status,
  reviewCount,
  starred,
  hasNote,
  answerVisible,
  onToggleStarred,
  onOpenNote,
  onReveal,
}: {
  question: Question
  status: StudyStatus
  reviewCount: number
  starred: boolean
  hasNote: boolean
  answerVisible: boolean
  onToggleStarred: () => void
  onOpenNote: () => void
  onReveal: () => void
}) {
  const noteLabel = hasNote ? '打开题目笔记' : '添加题目笔记'
  const starLabel = starred ? '取消重点题' : '标记为重点题'
  const meta = [question.module, DIFFICULTY_LABELS[question.difficulty]]
  const footnote = [
    ...question.tags.map((tag) => `#${tag}`),
    ...(reviewCount > 0 ? [`复习 ${reviewCount} 次`] : []),
  ]
  return (
    <header className="flex flex-col gap-3 rounded-card bg-canvas p-5 shadow-card sm:p-6">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-fg-muted">
          <ModuleMark moduleKey={question.moduleKey} size="sm" />
          <span className="truncate">{meta.join(' · ')}</span>
          {status !== 'unlearned' && (
            <Tag variant={status === 'mastered' ? 'success' : 'warning'}>
              {status === 'mastered' ? '已掌握' : '待复习'}
            </Tag>
          )}
        </div>
        <div className="-my-1.5 -mr-2 flex shrink-0 items-center gap-0.5">
          <Tooltip content={starLabel}>
            <UIButton
              variant="ghost"
              size="icon"
              onClick={onToggleStarred}
              aria-pressed={starred}
              aria-label={starLabel}
            >
              <Star className={starred ? 'fill-warning text-warning' : undefined} />
            </UIButton>
          </Tooltip>
          <Tooltip content={noteLabel} shortcut="N">
            <UIButton
              variant="ghost"
              size="icon"
              onClick={onOpenNote}
              aria-label={noteLabel}
              className="relative"
            >
              <NotebookPen />
              {hasNote ? (
                <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />
              ) : null}
            </UIButton>
          </Tooltip>
        </div>
      </div>

      <h1 className="text-[17px] leading-[1.6] font-semibold text-fg">{question.question}</h1>

      {footnote.length > 0 && (
        <p className="text-xs leading-relaxed text-fg-subtle">{footnote.join(' · ')}</p>
      )}

      {!answerVisible && (
        <button
          type="button"
          onClick={onReveal}
          className="mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-muted text-md font-medium text-fg-muted transition-colors duration-150 ease-pk hover:bg-muted-hover hover:text-fg"
        >
          <Eye className="size-4" />
          查看参考答案
          <Kbd className="max-sm:hidden">Space</Kbd>
        </button>
      )}
    </header>
  )
}
