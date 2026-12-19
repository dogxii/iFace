import {
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Flame,
  NotebookPen,
  PenLine,
  SearchX,
  Sparkles,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MarkdownRenderer } from '@/components/ui/LazyMarkdownRenderer'
import { useDelayedFlag } from '@/hooks/useDelayedFlag'
import { useQuestions } from '@/hooks/useQuestions'
import { getQuestionFlag, getQuestionNote, setQuestionStarred } from '@/lib/db'
import { type LearningCheckQuestion, loadLearningChecksForQuestion } from '@/lib/learningCheck'
import { useAIStore } from '@/store/useAIStore'
import { clearSessionReview, useStudyStore } from '@/store/useStudyStore'
import { useUIState } from '@/store/useUIStore'
import type { Question, StudyStatus } from '@/types'
import {
  cn,
  EmptyState,
  PageHeader,
  Tooltip,
  toast,
  Button as UIButton,
  Skeleton as UISkeleton,
} from '@/ui'
import './questionDetail.css'
import { AnswerAnnotationToolbar, AnswerCommentMarkers, hashAnswerText } from './annotations'
import { blurActiveControl, MyAnswerInput, withLearningCheckSearch } from './answerInput'
import {
  AnswerAIButton,
  AnswerOverrideEditor,
  AnswerOverrideHeaderMeta,
  AnswerPanelTabs,
  type AnswerPanelView,
} from './answerPanel'
import { DetailBreadcrumb, QuestionIntro } from './detailSections'
import { LearningCheckPanel } from './learningCheck'
import { activeMasteryKey, type MasteryKey } from './mastery'
import { MasteryFooter, MasteryHeaderControl, MobileQuestionNav } from './masteryControls'
import { ModuleQuestionPanel } from './modulePanel'
import { PracticeDesk, PracticeRating } from './PracticeDesk'
import { ShortcutHints, StreakCelebration } from './session'
import { adjacentInModule, type PracticeRoute, resolveAdjacent } from './sessionNav'
import { DetailSidePanel, useDetailLayout } from './sidePanel'
import { AnswerTocRail } from './tocRail'
import { useAnswerAnnotations } from './useAnswerAnnotations'
import { useAnswerOverride } from './useAnswerOverride'
import { useDetailHotkeys } from './useDetailHotkeys'
import { type PracticeRound, usePracticeRound } from './usePracticeRound'

const STREAK_MILESTONES = [3, 5, 10, 20, 50]

interface QuestionProps {
  question: Question
  allQuestions: Question[]
}

export default function QuestionDetailPage({ session }: { session: PracticeRoute | null }) {
  const { id } = useParams()
  const { allQuestions, initializing, error } = useQuestions()
  const placeholder = useDelayedFlag(initializing)
  const question = allQuestions.find((q) => q.id === id)
  // ── Loading ──────────────────────────────────────────────────────────────

  if (initializing) {
    if (!placeholder) return null
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4 px-4 pt-10 sm:px-6">
        <div className="flex gap-2">
          <UISkeleton className="h-[22px] w-16" />
          <UISkeleton className="h-[22px] w-12" />
        </div>
        <UISkeleton className="h-8 w-4/5" />
        <UISkeleton className="h-8 w-3/5" />
        <UISkeleton className="mt-4 h-16 w-full rounded-2xl" />
        <UISkeleton className="h-36 w-full rounded-2xl" />
      </div>
    )
  }

  if (!question) {
    return (
      <div className="mx-auto w-full max-w-[760px] px-4 pt-10 sm:px-6">
        <EmptyState
          icon={<SearchX />}
          title={error ? '题库加载失败' : '找不到该题目'}
          description={error ?? `题目 ID：${id}`}
          action={
            <UIButton asChild variant="primary" size="sm">
              <Link to="/questions">返回题库</Link>
            </UIButton>
          }
        />
      </div>
    )
  }

  const props = { question, allQuestions }
  return session ? (
    <PracticeSession {...props} session={session} />
  ) : (
    <QuestionDetail key={id} {...props} />
  )
}

function PracticeSession({ session, ...props }: QuestionProps & { session: PracticeRoute }) {
  const round = usePracticeRound(session, props.allQuestions, props.question.id)
  return <QuestionDetail key={`${round.revision}:${props.question.id}`} {...props} round={round} />
}

function QuestionDetail({
  question,
  allQuestions,
  round,
}: QuestionProps & { round?: PracticeRound }) {
  const id = question.id
  const questionId = id
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const {
    records,
    getStatus,
    rateQuestion,
    getRecord,
    studyMode,
    answerNavigationMode,
    mobileQuestionNavEnabled,
    aiFabVisible,
    streak,
  } = useStudyStore()
  const { config: aiConfig } = useAIStore()
  const settingsOpen = useUIState((state) => state.settingsOpen)
  const openSettings = useUIState((state) => state.openSettings)
  const sidePanel = useUIState((state) => state.sidePanel)
  const setSidePanel = useUIState((state) => state.setSidePanel)
  const toggleSidePanel = useUIState((state) => state.toggleSidePanel)
  const panelLayout = useDetailLayout(Boolean(round))
  const setModulePanelPinned = useUIState((state) => state.setModulePanelPinned)

  const [answerVisible, setAnswerVisible] = useState(false)
  const [marking, setMarking] = useState(false)
  const [justMarked, setJustMarked] = useState<StudyStatus | null>(null)
  const [lastPressedKey, setLastPressedKey] = useState<MasteryKey | null>(null)
  const [requestedView, setAnswerPanelView] = useState<AnswerPanelView>('answer')
  const [moduleSheetOpen, setModuleSheetOpen] = useState(false)
  const [hasNote, setHasNote] = useState(false)
  const [flag, setFlag] = useState<boolean | null>(null)
  const starred = flag === true
  const savingStar = useRef(false)
  const [celebrationStreak, setCelebrationStreak] = useState(0)
  const [checked, setChecked] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [noteRefreshKey, setNoteRefreshKey] = useState(0)
  const [learningChecks, setLearningChecks] = useState<LearningCheckQuestion[] | null>(null)
  const markingRef = useRef(false)
  const sessionIds = round?.ids ?? []
  const checkSearchParam = searchParams.get('check')
  const sessionIdentity = round?.search ?? ''
  const moduleQuestionNavigationSearch =
    answerNavigationMode === 'check' ? withLearningCheckSearch('') : ''

  const questionNavigationSearch = round?.search ?? moduleQuestionNavigationSearch
  const currentModuleQuestions = useMemo(
    () => allQuestions.filter((item) => item.module === question.module),
    [allQuestions, question.module],
  )
  const { prevId, nextId } = resolveAdjacent(
    sessionIds,
    questionId,
    { prev: searchParams.get('prev'), next: searchParams.get('next') },
    adjacentInModule(currentModuleQuestions, id, question.module),
  )

  // ── Answer ───────────────────────────────────────────────────────────────
  const answer = useAnswerOverride(id, question)
  const answerSkeletonVisible = useDelayedFlag(answer.loading)
  const hasLearningCheck = Boolean(learningChecks?.length)
  const checkSkeletonVisible = useDelayedFlag(learningChecks === null)
  // Don't reveal a solution while the requested quiz is still loading.
  const answerPanelView = learningChecks?.length === 0 ? 'answer' : requestedView
  const displayedAnswerHash = hashAnswerText(answer.displayedText)
  const annotations = useAnswerAnnotations({
    id,
    question,
    answerHash: displayedAnswerHash,
    active: answerVisible && answerPanelView === 'answer' && !answer.editMode && !answer.loading,
    resetKey: `${answer.editMode}|${answerPanelView}|${answerVisible}|${displayedAnswerHash}`,
  })

  const startWithCheck =
    !round?.reveal && (answerNavigationMode === 'check' || checkSearchParam === '1')
  const shouldAutoRevealAnswer =
    studyMode === 'memory-only' || startWithCheck || Boolean(round?.reveal)

  // Reset when the question or practice session changes. A retry session can
  // legitimately restart from the same question id with a new session key.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sessionIdentity intentionally resets state when the same question restarts in a new practice session.
  useEffect(() => {
    markingRef.current = false
    setMarking(false)
    setAnswerVisible(shouldAutoRevealAnswer)
    setJustMarked(null)
    setLastPressedKey(null)
    setAnswerPanelView(startWithCheck ? 'check' : 'answer')
    window.scrollTo({ top: 0, behavior: 'auto' })
    // Clear per-question session review guard so the new question starts fresh
    return () => {
      if (id) clearSessionReview(id)
    }
  }, [id, sessionIdentity, shouldAutoRevealAnswer, startWithCheck])

  useEffect(() => {
    let cancelled = false
    setLearningChecks(null)
    loadLearningChecksForQuestion(question)
      .then((checks) => {
        if (!cancelled) setLearningChecks(checks)
      })
      .catch(() => {
        if (!cancelled) setLearningChecks([])
      })
    return () => {
      cancelled = true
    }
  }, [question])

  // ?note=1 opens the note drawer once (links from the dashboard and search).
  useEffect(() => {
    if (searchParams.get('note') !== '1') return
    setSidePanel('notes')
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('note')
    setSearchParams(nextParams, { replace: true })
  }, [searchParams, setSearchParams, setSidePanel])

  useEffect(() => {
    let cancelled = false
    getQuestionNote(id)
      .then((note) => {
        if (!cancelled) setHasNote(Boolean(note?.content.trim()))
      })
      .catch(() => {
        if (!cancelled) setHasNote(false)
      })
    getQuestionFlag(id)
      .then((flag) => {
        if (!cancelled) setFlag((current) => current ?? Boolean(flag?.starred))
      })
      .catch(() => {
        if (!cancelled) setFlag((current) => current ?? false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const currentStatus = id ? getStatus(id) : 'unlearned'
  const reviewCount = (id ? getRecord(id) : undefined)?.reviewCount ?? 0

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleSetStatus = async (status: StudyStatus, key: MasteryKey) => {
    if (round) return round.mark(key)
    if (markingRef.current) return
    markingRef.current = true
    setMarking(true)
    try {
      await rateQuestion(id, status)
      setJustMarked(status)
      setLastPressedKey(key)
      const newStreak = streak.currentStreak + 1
      if (STREAK_MILESTONES.includes(newStreak)) setCelebrationStreak(newStreak)
    } catch {
      toast.error('自评保存失败，请重试')
    } finally {
      markingRef.current = false
      setMarking(false)
    }
  }

  function showPracticeView(view: AnswerPanelView | 'write') {
    round?.dismissNotice()
    if (view === 'check') setChecked(false)
    setAnswerVisible(view !== 'write')
    setAnswerPanelView(view === 'check' ? 'check' : 'answer')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const handleRevealAnswer = useCallback(() => {
    setAnswerVisible(true)
    setJustMarked(null)
    setLastPressedKey(null)
    if (hasLearningCheck && answerNavigationMode === 'check') setAnswerPanelView('check')
  }, [answerNavigationMode, hasLearningCheck])

  const navigateTo = useCallback(
    (targetId: string | null | undefined) => {
      if (!targetId) return
      navigate(`/questions/${encodeURIComponent(targetId)}${questionNavigationSearch}`)
    },
    [navigate, questionNavigationSearch],
  )
  const goPrev = () => {
    blurActiveControl()
    navigateTo(prevId)
  }
  const goNext = () => {
    blurActiveControl()
    navigateTo(nextId)
  }

  const handleModuleQuestionNavigate = useCallback(
    (targetId: string) => {
      setModuleSheetOpen(false)
      if (targetId === id) return
      navigate(`/questions/${targetId}${moduleQuestionNavigationSearch}`)
    },
    [id, moduleQuestionNavigationSearch, navigate],
  )

  const handleNoteSaved = useCallback(() => {
    setHasNote(true)
    setNoteRefreshKey((value) => value + 1)
  }, [])

  const handleToggleStarred = useCallback(async () => {
    if (savingStar.current) return
    savingStar.current = true
    let previous = flag
    try {
      previous ??= Boolean((await getQuestionFlag(id))?.starred)
      setFlag(!previous)
      await setQuestionStarred(id, !previous)
    } catch {
      setFlag(previous)
      toast.error('收藏更新失败，请重试')
    } finally {
      savingStar.current = false
    }
  }, [id, flag])

  const handleStartAnswerEdit = () => {
    setAnswerPanelView('answer')
    answer.startEdit()
  }

  // On wide screens the module list docks beside the page; elsewhere it is a sheet.
  const toggleModule = () => {
    if (panelLayout.moduleDocked) setModulePanelPinned(false)
    else if (panelLayout.moduleCanDock) setModulePanelPinned(true)
    else setModuleSheetOpen((open) => !open)
  }

  useDetailHotkeys({
    // The docked panel is non-modal: page shortcuts keep working unless the mobile sheet is up.
    overlayOpen:
      settingsOpen ||
      shortcutsOpen ||
      moduleSheetOpen ||
      (sidePanel !== null && !panelLayout.desktop),
    busy: () => markingRef.current || Boolean(round?.busy) || answer.editMode,
    answerVisible,
    checkView: answerPanelView === 'check' && !checked,
    toggleStar: handleToggleStarred,
    showShortcuts: round ? () => setShortcutsOpen(true) : undefined,
    returnToDraft:
      round && studyMode !== 'memory-only' ? () => showPracticeView('write') : undefined,
    toggleNote: () => toggleSidePanel('notes'),
    toggleAI: () => toggleSidePanel('ai'),
    toggleModule,
    revealAnswer: round ? () => showPracticeView('answer') : handleRevealAnswer,
    setStatus: handleSetStatus,
    goPrev: () => navigateTo(prevId),
    goNext: () => navigateTo(nextId),
  })

  // ── Render ───────────────────────────────────────────────────────────────

  const isAiEnabled = aiConfig.enabled && aiConfig.apiKey.trim().length > 0
  const answerHeading = answer.hasCustom && !answer.showOriginal ? '自定义答案' : '参考答案'
  const showAnswerContent = answerPanelView === 'answer'
  const answerInteractive = showAnswerContent && !answer.editMode && !answer.loading
  const showAnswerInputAbove = studyMode === 'answer-first'
  const showAnswerInputInside = studyMode === 'answer-alongside'
  const showMobileQuestionNav = mobileQuestionNavEnabled
  // With the bottom bar on, it is the only prev / next on phones.
  const hideOnPhone = showMobileQuestionNav ? 'max-sm:hidden' : undefined
  const mastery = {
    activeKey: activeMasteryKey(currentStatus, justMarked, lastPressedKey),
    reviewCount,
    marking,
    onMark: handleSetStatus,
  }
  // The FAB floats over content, so it only shows when nothing else offers AI: not once the
  // answer card (with its own AI button) is open, and not above the phone bottom bar.
  const showMobileAiFab =
    aiFabVisible && sidePanel === null && !answerVisible && !showMobileQuestionNav
  const modulePosition = `${Math.max(1, currentModuleQuestions.findIndex((item) => item.id === question.id) + 1)} / ${currentModuleQuestions.length}`

  const answerInputProps = {
    questionId,
    questionText: question.question,
    answerText: answer.effectiveText,
    onOpenAIPanel: () => setSidePanel('ai'),
    onOpenNote: () => setSidePanel('notes'),
    isAiEnabled,
    onNoteSaved: handleNoteSaved,
  }

  const answerPanel = answerVisible && (
    // On phones the answer drops its card chrome so text and code get the full width.
    <div
      className={
        round
          ? 'practice-reader relative flex min-w-0 flex-col gap-4'
          : 'relative flex flex-col gap-5 sm:rounded-2xl sm:border sm:border-line sm:bg-canvas sm:p-6'
      }
    >
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3',
          !round && 'border-b border-line pb-3.5',
        )}
      >
        <div className="flex min-w-0 flex-auto flex-wrap items-center gap-2.5">
          {round ? (
            <>
              <h2 className="text-lg font-bold tracking-tight text-fg sm:text-[19px]">
                {showAnswerContent ? answerHeading : '小测'}
              </h2>
              {hasLearningCheck && !answer.editMode && (
                <UIButton
                  variant="ghost"
                  className="ml-auto bg-muted"
                  onClick={() => showPracticeView(showAnswerContent ? 'check' : 'answer')}
                >
                  {showAnswerContent ? '小测' : '查看参考答案'}
                </UIButton>
              )}
            </>
          ) : hasLearningCheck ? (
            <AnswerPanelTabs
              activeView={answerPanelView}
              answerLabel={answerHeading}
              onChange={(view) => {
                if (view === 'check') {
                  answer.setEditMode(false)
                  annotations.setSelection(null)
                }
                setAnswerPanelView(view)
              }}
            />
          ) : (
            <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <BookOpenCheck className="size-4 text-accent" />
              {answerHeading}
            </h2>
          )}
          {answer.hasCustom && !answer.editMode && (
            <AnswerOverrideHeaderMeta
              updatedAt={answer.override?.updatedAt ?? null}
              showingOriginal={answer.showOriginal}
              onToggleOriginal={() => {
                setAnswerPanelView('answer')
                answer.setShowOriginal((value) => !value)
              }}
            />
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <AnswerAIButton
            title={answer.hasCustom ? '编辑自定义答案' : '编辑参考答案'}
            active={answer.editMode}
            onClick={handleStartAnswerEdit}
          >
            <PenLine />
          </AnswerAIButton>
          <AnswerAIButton
            title={isAiEnabled ? '打开 AI 助手（A）' : 'AI 助手（请先配置，快捷键 A）'}
            active={sidePanel === 'ai'}
            onClick={() => setSidePanel('ai')}
          >
            <Sparkles />
          </AnswerAIButton>
        </div>
      </div>

      {answerPanelView === 'check' && !learningChecks ? (
        <UISkeleton className={cn('h-24 w-full', !checkSkeletonVisible && 'invisible')} />
      ) : answerPanelView === 'check' ? (
        <LearningCheckPanel
          key={`learning-check-${question.id}`}
          checks={learningChecks ?? []}
          onChecked={round ? setChecked : undefined}
        />
      ) : answer.editMode ? (
        <AnswerOverrideEditor
          draft={answer.draft}
          saveStatus={answer.saveStatus}
          canSave={answer.canSave}
          onDraftChange={answer.setDraft}
          onSave={answer.save}
          onCancel={answer.cancelEdit}
          onRestoreDefault={answer.restoreDefault}
        />
      ) : answer.loading ? (
        // A custom answer usually loads within a frame; only show a skeleton if it's slow.
        <UISkeleton className={cn('h-24 w-full', !answerSkeletonVisible && 'invisible')} />
      ) : (
        <section
          ref={annotations.contentRef}
          className="prose answer-annotation-content relative min-w-0"
          aria-label="答案内容"
        >
          <MarkdownRenderer content={answer.displayedText} />
        </section>
      )}

      {answerInteractive && annotations.selection && (
        <AnswerAnnotationToolbar
          toolbarRef={annotations.toolbarRef}
          selection={annotations.selection}
          commentOpen={annotations.commentOpen}
          commentDraft={annotations.commentDraft}
          saving={annotations.saving}
          onHighlight={(color) => annotations.create('highlight', color)}
          onClearHighlight={annotations.clearHighlight}
          onOpenComment={() => annotations.setCommentOpen(true)}
          onCommentDraftChange={annotations.setCommentDraft}
          onSaveComment={annotations.saveComment}
          onCancel={annotations.cancel}
        />
      )}

      {answerInteractive && (
        <AnswerTocRail
          compact={Boolean(round)}
          key={displayedAnswerHash}
          rootRef={annotations.contentRef}
        />
      )}

      {answerInteractive && (
        <AnswerCommentMarkers
          rootRef={annotations.contentRef}
          annotations={annotations.visible}
          activeId={annotations.activeCommentId}
          onActiveChange={annotations.setActiveCommentId}
          onDelete={annotations.deleteComment}
        />
      )}

      {!round && (
        <MasteryFooter
          {...mastery}
          status={currentStatus}
          justMarked={justMarked !== null}
          advancing={false}
          // The mobile bottom bar already carries the rating.
          className={cn(showMobileQuestionNav && 'max-sm:hidden')}
        />
      )}
      {/* "answer-alongside": compact answer box inside the card */}
      {showAnswerContent && showAnswerInputInside && (
        <MyAnswerInput key={`answer-inside-${questionId}`} {...answerInputProps} compact />
      )}
      {round && !answer.editMode && (showAnswerContent || checked) && (
        <PracticeRating
          round={round}
          questionId={id}
          reviewCount={reviewCount}
          stickyOnPhone={mobileQuestionNavEnabled}
        />
      )}
    </div>
  )

  const panels = (
    <>
      <ModuleQuestionPanel
        layout={panelLayout}
        sheetOpen={moduleSheetOpen && !panelLayout.moduleDocked}
        onSheetOpenChange={setModuleSheetOpen}
        question={question}
        questions={currentModuleQuestions}
        records={records}
        onNavigate={handleModuleQuestionNavigate}
      />

      <DetailSidePanel
        layout={panelLayout}
        question={{ ...question, answer: answer.displayedText }}
        answerVisible={answerVisible}
        noteRefreshKey={noteRefreshKey}
        onNoteContentChange={setHasNote}
        onOpenAISettings={() => openSettings('ai')}
      />
    </>
  )

  if (round) {
    return (
      <div style={panelLayout.docked ? { paddingRight: panelLayout.width } : undefined}>
        <PracticeDesk
          round={round}
          question={question}
          bank={allQuestions}
          starred={starred}
          hasNote={hasNote}
          onStar={handleToggleStarred}
          onModule={toggleModule}
          answerVisible={answerVisible}
          hasCheck={hasLearningCheck}
          onReveal={showPracticeView}
          onNavigate={navigateTo}
          shortcutsOpen={shortcutsOpen}
          onShortcutsChange={setShortcutsOpen}
          prevId={prevId}
          nextId={nextId}
          showReaderPager={!showAnswerInputAbove}
        >
          {showAnswerInputAbove && (
            <MyAnswerInput
              {...answerInputProps}
              practice={{
                reading: answerVisible,
                reveal: () => showPracticeView('answer'),
                edit: () => showPracticeView('write'),
              }}
            />
          )}
          {answerPanel}
        </PracticeDesk>
        {panels}
      </div>
    )
  }

  return (
    <div
      style={
        {
          '--panel-w': `${panelLayout.width}px`,
          '--module-w': `${panelLayout.moduleWidth}px`,
        } as React.CSSProperties
      }
      className={cn(
        'min-w-0',
        panelLayout.docked && 'pr-[var(--panel-w)]',
        panelLayout.moduleDocked && 'pl-[var(--module-w)]',
      )}
    >
      <PageHeader
        title={
          <DetailBreadcrumb
            module={question.module}
            position={modulePosition}
            moduleOpen={panelLayout.moduleDocked || moduleSheetOpen}
            onOpenModule={toggleModule}
          />
        }
        actions={
          <>
            <Tooltip content="上一题" shortcut="←">
              <UIButton
                variant="secondary"
                size="icon"
                aria-label="上一题"
                disabled={!prevId}
                className={hideOnPhone}
                onClick={() => navigateTo(prevId)}
              >
                <ChevronLeft />
              </UIButton>
            </Tooltip>
            <Tooltip content="下一题" shortcut="→">
              <UIButton
                variant="secondary"
                size="icon"
                aria-label="下一题"
                disabled={!nextId}
                className={hideOnPhone}
                onClick={() => navigateTo(nextId)}
              >
                <ChevronRight />
              </UIButton>
            </Tooltip>
            {answerVisible ? (
              <>
                <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
                <div className="max-sm:hidden">
                  <MasteryHeaderControl {...mastery} />
                </div>
              </>
            ) : null}
            <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
            <Tooltip content={sidePanel === 'notes' ? '关闭笔记' : '笔记'} shortcut="N">
              <UIButton
                variant={sidePanel === 'notes' ? 'secondary' : 'ghost'}
                size="icon"
                aria-label="笔记"
                aria-pressed={sidePanel === 'notes'}
                className="hidden sm:inline-flex"
                onClick={() => toggleSidePanel('notes')}
              >
                <NotebookPen />
              </UIButton>
            </Tooltip>
            <UIButton
              className="hidden sm:inline-flex"
              variant={sidePanel === 'ai' ? 'secondary' : 'ghost'}
              aria-pressed={sidePanel === 'ai'}
              shortcut="A"
              onClick={() => toggleSidePanel('ai')}
            >
              <Sparkles />问 AI
            </UIButton>
          </>
        }
      />
      <div className="@container/detail">
        <div
          className={cn(
            'question-detail-page mx-auto flex w-full max-w-[760px] flex-col gap-4 px-4 pt-6 pb-16 sm:px-6 lg:pt-10',
            showMobileQuestionNav && 'max-sm:pb-[calc(80px+env(safe-area-inset-bottom))]',
          )}
        >
          <QuestionIntro
            question={question}
            status={currentStatus}
            reviewCount={reviewCount}
            starred={starred}
            hasNote={hasNote}
            answerVisible={answerVisible}
            onToggleStarred={handleToggleStarred}
            onOpenNote={() => setSidePanel('notes')}
            onReveal={handleRevealAnswer}
          />

          {/* "answer-first": write your own answer above the reference */}
          {showAnswerInputAbove && (
            <MyAnswerInput
              key={`answer-above-${questionId}`}
              {...answerInputProps}
              collapseWhenEmpty={answerVisible}
            />
          )}

          {answerPanel}
          {streak.currentStreak >= 2 && (
            <p className="flex w-fit items-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-1 text-xs text-fg-muted">
              <Flame className="size-3.5 text-warning" />
              <span className="font-semibold tabular-nums text-fg">{streak.currentStreak}</span>
              连击
              {streak.bestStreak > streak.currentStreak && (
                <span className="text-fg-subtle">· 最高 {streak.bestStreak}</span>
              )}
              <span className="text-fg-subtle">· 今日 {streak.todayCount} 题</span>
            </p>
          )}

          <ShortcutHints answerVisible={answerVisible} />

          <nav
            aria-label="题目导航"
            className={cn(
              'flex items-center justify-between border-t border-line pt-4',
              hideOnPhone,
            )}
          >
            <UIButton variant="ghost" disabled={!prevId} onClick={goPrev}>
              <ChevronLeft />
              上一题
            </UIButton>
            <UIButton variant="ghost" asChild>
              <Link to={`/questions?module=${encodeURIComponent(question.module)}`}>返回列表</Link>
            </UIButton>
            <UIButton variant="ghost" disabled={!nextId} onClick={goNext}>
              下一题
              <ChevronRight />
            </UIButton>
          </nav>
        </div>
      </div>

      {panels}
      {celebrationStreak > 0 && (
        <StreakCelebration streak={celebrationStreak} onDone={() => setCelebrationStreak(0)} />
      )}

      {showMobileQuestionNav && (
        <MobileQuestionNav
          {...mastery}
          prevDisabled={!prevId}
          nextDisabled={!nextId}
          answerVisible={answerVisible}
          onPrev={goPrev}
          onNext={goNext}
          onReveal={handleRevealAnswer}
        />
      )}

      {showMobileAiFab && (
        <Tooltip content={isAiEnabled ? 'AI 助手' : 'AI 助手（请先配置）'} shortcut="A">
          <button
            type="button"
            onClick={() => setSidePanel('ai')}
            aria-label="打开 AI 助手"
            className="fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-[36] grid size-12 place-items-center rounded-full border border-line bg-elevated text-accent shadow-raised transition-transform hover:scale-105 active:scale-95 lg:hidden"
          >
            <Sparkles className="size-5" />
          </button>
        </Tooltip>
      )}
    </div>
  )
}
