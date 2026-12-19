import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPracticeSessionPath } from '@/lib/practiceSession'
import { clearSessionReview, useStudyState } from '@/store/useStudyStore'
import type { Question } from '@/types'
import { toast } from '@/ui'
import { withLearningCheckSearch } from './answerInput'
import { MASTERY_OPTIONS, type MasteryKey } from './mastery'
import { currentMarks, nextUnrated, type RoundMarks, readRound, saveRound } from './practiceRound'
import { type PracticeRoute, summarizeSession } from './sessionNav'

/** Owned by the route, outside the keyed question editor. */
export function usePracticeRound(route: PracticeRoute, bank: Question[], id: string) {
  const navigate = useNavigate()
  const records = useStudyState((state) => state.records)
  const rateQuestion = useStudyState((state) => state.rateQuestion)
  const checkFirst = useStudyState((state) => state.answerNavigationMode === 'check')
  const search = checkFirst ? withLearningCheckSearch(route.search) : route.search
  const [saved, setSaved] = useState(() => readRound(route.identity))
  const [finished, setFinished] = useState(false)
  const [revision, setRevision] = useState(0)
  const [revealId, setRevealId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const [notice, setNotice] = useState<{ target: string; label: string } | null>(null)
  const undo = useRef<(() => Promise<void>) | null>(null)
  const active = useRef<string | null>(id)
  const questions = useMemo(() => {
    const byId = new Map(bank.map((q) => [q.id, q]))
    return route.ids.flatMap((key) => byId.get(key) ?? [])
  }, [bank, route.ids])
  const ids = useMemo(() => questions.map((q) => q.id), [questions])
  const marks = useMemo(() => currentMarks(ids, saved, records), [ids, saved, records])
  const stats = useMemo(() => summarizeSession(ids, records), [ids, records])

  useEffect(() => {
    active.current = id
    setRevealId((value) => (value === id ? value : null))
    setFinished(false)
    return () => {
      active.current = null
    }
  }, [id])

  useEffect(() => {
    if (!notice || id !== notice.target) return
    const message = toast.success(`已记录「${notice.label}」`, {
      duration: 5500,
      action: { label: '撤销', onClick: () => undo.current?.() },
    })
    const dismiss = (event: KeyboardEvent) => {
      if (['n', 'a', 'l', 's', '?', 'k', 'ArrowLeft', 'ArrowRight'].includes(event.key))
        setNotice(null)
    }
    window.addEventListener('keydown', dismiss)
    return () => {
      window.removeEventListener('keydown', dismiss)
      toast.dismiss(message)
    }
  }, [id, notice])

  function update(next: RoundMarks) {
    setSaved(next)
    saveRound(route.identity, next.size === ids.length ? new Map() : next)
  }

  function goTo(target: string) {
    navigate(`/questions/${encodeURIComponent(target)}${search}`)
  }

  async function mark(key: MasteryKey) {
    const option = MASTERY_OPTIONS.find((item) => item.key === key)
    if (!option || writing.current) return
    writing.current = true
    setBusy(true)
    try {
      setNotice(null)
      const rating = await rateQuestion(id, option.status)
      if (!active.current) return
      const next = new Map(marks).set(id, { key, at: rating.record.lastUpdated })
      update(next)

      undo.current = async () => {
        if (writing.current) return
        writing.current = true
        setBusy(true)
        try {
          if (!(await rating.undo())) {
            toast.error('记录已更新，无法撤销上次自评')
            return
          }
          if (!active.current) return
          clearSessionReview(id)
          update(marks)
          undo.current = null
          setNotice(null)
          setFinished(false)
          setRevealId(id)
          setRevision((value) => value + 1)
          goTo(id)
        } catch {
          toast.error('撤销失败，请重试')
        } finally {
          writing.current = false
          setBusy(false)
        }
      }

      if (active.current !== id) return
      const target = nextUnrated(ids, id, next)
      if (target) {
        setNotice({ target, label: key === '3' ? '已掌握' : option.label })
        goTo(target)
      } else {
        setFinished(true)
      }
    } catch {
      toast.error('自评保存失败，请重试')
    } finally {
      writing.current = false
      setBusy(false)
    }
  }

  function restart(selected: string[]) {
    if (writing.current || !selected.length) return
    setNotice(null)
    update(new Map())
    setFinished(false)
    setRevealId(null)
    setRevision((value) => value + 1)
    undo.current = null
    navigate(createPracticeSessionPath(selected[0], selected))
  }

  return {
    questions,
    ids,
    marks,
    stats,
    busy,
    mark,
    finished,
    setFinished,
    reveal: revealId === id,
    revision,
    restart,
    search,
    undo: () => undo.current?.(),
    dismissNotice: () => setNotice(null),
  }
}

export type PracticeRound = ReturnType<typeof usePracticeRound>
