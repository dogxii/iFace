// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { createPracticeSessionPath, savePracticeSession } from '@/lib/practiceSession'
import type { Question } from '@/types'
import {
  currentMarks,
  nextUnrated,
  practiceGroups,
  type RoundMarks,
  readRound,
  saveRound,
} from './practiceRound'
import { practiceRoute } from './sessionNav'

beforeEach(() => sessionStorage.clear())

describe('practice route', () => {
  it('retains imported IDs with delimiters across the first and following links', () => {
    for (const ids of [
      ['a+b', 'a&b', 'a#b'],
      ['主题/1', 'a,b'],
    ]) {
      const url = new URL(createPracticeSessionPath(ids[0], ids), 'http://localhost')
      expect(decodeURIComponent(url.pathname)).toBe(`/questions/${ids[0]}`)
      const first = practiceRoute(ids[0], url.searchParams)
      expect(first?.ids).toEqual(ids)
      expect(practiceRoute(ids[1], new URLSearchParams(first?.search))?.ids).toEqual(ids)
    }
  })

  it('only focuses a question that is actually in the session', () => {
    const ids = new URLSearchParams('ids=a,b,b')
    expect(practiceRoute('b', ids)?.ids).toEqual(['a', 'b'])
    expect(practiceRoute('x', ids)).toBeNull()
    expect(practiceRoute(undefined, ids)).toBeNull()
    expect(practiceRoute('b', new URLSearchParams('session=missing'))).toBeNull()
    const key = savePracticeSession(['a', 'b'])
    const stored = practiceRoute('a', new URLSearchParams(`session=${key}`))
    expect(stored?.ids).toEqual(['a', 'b'])
    expect(stored?.search).toBe(`?session=${key}`)
  })
})

describe('practice round', () => {
  const ids = ['a', 'b', 'c']
  const marks: RoundMarks = new Map([['b', { key: '1', at: 2 }]])

  it('skips rated questions, wraps around, and finishes only after the last unrated card', () => {
    expect(nextUnrated(ids, 'a', marks)).toBe('c')
    expect(nextUnrated(ids, 'c', marks)).toBe('a')
    expect(nextUnrated(['a', 'b'], 'a', marks)).toBeNull()
    expect(nextUnrated(['a'], 'a', new Map())).toBeNull()
  })

  it('resumes only matching marks from this session and ignores newer or removed records', () => {
    saveRound('ids:a,b,c', marks)
    expect(readRound('ids:a,b').size).toBe(0)
    const saved = readRound('ids:a,b,c')
    expect(saved).toEqual(marks)
    const record = { questionId: 'b', status: 'review' as const, lastUpdated: 2, reviewCount: 1 }
    expect(currentMarks(ids, saved, { b: record })).toEqual(marks)
    expect(currentMarks(ids, saved, {})).toEqual(new Map())
    expect(currentMarks(ids, saved, { b: { ...record, lastUpdated: 3 } })).toEqual(new Map())
    expect(currentMarks(['a'], saved, { b: record })).toEqual(new Map())
  })

  it('groups the whole bank in module order, including custom modules and partial groups', () => {
    const q = (id: string, module: string): Question => ({
      id,
      module,
      difficulty: 1,
      question: id,
      tags: [],
      answer: 'example',
    })
    const groups = practiceGroups([q('1', 'JS'), q('2', '自定义'), q('3', 'JS'), q('4', 'JS')], 2)
    expect(
      groups.map(({ module, number, questions }) => [
        module,
        number,
        questions.map((item) => item.id),
      ]),
    ).toEqual([
      ['JS', 1, ['1', '3']],
      ['JS', 2, ['4']],
      ['自定义', 1, ['2']],
    ])
  })
})
