import { toDateKey } from '@/lib/date'
import type { Question, StudyRecordMap } from '@/types'
import type { MasteryKey } from './mastery'

/** Only the most recent unfinished round is resumed in this tab. Records remain in IndexedDB. */
const ROUND_KEY = 'iface_practice_round'
export type RoundMarks = Map<string, { key: MasteryKey; at: number }>

export function readRound(identity: string): RoundMarks {
  const marks: RoundMarks = new Map()
  try {
    const data = JSON.parse(sessionStorage.getItem(ROUND_KEY) ?? 'null')
    if (data?.identity !== identity || data.day !== toDateKey() || !Array.isArray(data.marks)) {
      return marks
    }
    for (const item of data.marks) {
      if (
        typeof item?.id === 'string' &&
        ['1', '2', '3'].includes(item.key) &&
        Number.isFinite(item.at)
      ) {
        marks.set(item.id, { key: item.key, at: item.at })
      }
    }
  } catch {
    // Private browsing may not provide sessionStorage.
  }
  return marks
}

export function saveRound(identity: string, marks: RoundMarks) {
  try {
    const entries = [...marks].map(([id, mark]) => ({ id, ...mark }))
    sessionStorage.setItem(
      ROUND_KEY,
      JSON.stringify({ identity, day: toDateKey(), marks: entries }),
    )
  } catch {
    // Keep the current round in memory. This never affects the saved study records.
  }
}

/** Drop deleted questions and stale marks after a data reset or a newer mark in another tab. */
export function currentMarks(
  ids: string[],
  marks: RoundMarks,
  records: StudyRecordMap,
): RoundMarks {
  const current: RoundMarks = new Map()
  for (const id of ids) {
    const mark = marks.get(id)
    if (mark && records[id]?.lastUpdated === mark.at) current.set(id, mark)
  }
  return current
}

/** A jump to the last card must not finish the round while earlier questions remain. */
export function nextUnrated(ids: string[], current: string, marks: RoundMarks) {
  const start = ids.indexOf(current)
  for (let offset = 1; offset < ids.length; offset++) {
    const id = ids[(start + offset) % ids.length]
    if (!marks.has(id)) return id
  }
  return null
}

export function practiceGroups(questions: Question[], size = 10) {
  const modules = new Map<string, Question[]>()
  for (const question of questions) {
    const list = modules.get(question.module) ?? []
    list.push(question)
    modules.set(question.module, list)
  }
  return [...modules].flatMap(([module, list]) => {
    const groups = []
    for (let i = 0; i < list.length; i += size) {
      groups.push({ module, number: i / size + 1, questions: list.slice(i, i + size) })
    }
    return groups
  })
}
