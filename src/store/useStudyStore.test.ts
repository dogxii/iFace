import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type DataSource, localDataSource, setDataSource } from '@/data/source'
import type { StudyRecord } from '@/types'

vi.mock('@/lib/questionLoader', () => ({ invalidateDailyCache: vi.fn(async () => {}) }))

const { useStudyState, clearSessionReview } = await import('./useStudyStore')

function memoryRecords(initial: StudyRecord[] = []) {
  const map = new Map(initial.map((r) => [r.questionId, r]))
  const records: DataSource['records'] = {
    list: async () => [...map.values()],
    get: async (id) => map.get(id),
    put: async (r) => void map.set(r.questionId, r),
    remove: async (id) => void map.delete(id),
    clear: async () => map.clear(),
  }
  return { map, records }
}

describe('study store', () => {
  let map: Map<string, StudyRecord>

  beforeEach(async () => {
    const memory = memoryRecords([
      { questionId: 'a', status: 'mastered', lastUpdated: 1, reviewCount: 0 },
    ])
    map = memory.map
    setDataSource({ ...localDataSource, records: memory.records })
    clearSessionReview('b')
    await useStudyState.getState().reloadRecords()
  })

  it('loads records and derives status counts', () => {
    const state = useStudyState.getState()
    expect(state.initialized).toBe(true)
    expect(state.statusCounts).toEqual({ unlearned: 0, mastered: 1, review: 0 })
  })

  it('updates memory and storage when a status is set', async () => {
    await useStudyState.getState().setStatus('b', 'review')
    await useStudyState.getState().setStatus('b', 'review')
    const state = useStudyState.getState()
    expect(state.getStatus('b')).toBe('review')
    expect(state.records.b.reviewCount).toBe(1)
    expect(state.statusCounts.review).toBe(1)
    expect(map.get('b')?.status).toBe('review')
  })

  it('undo restores the original record, the review guard and the daily counters', async () => {
    const state = useStudyState.getState()
    const original = map.get('a')
    const first = await state.rateQuestion('a', 'review')
    expect(map.get('a')?.reviewCount).toBe(1)
    expect(useStudyState.getState().streak.todayCount).toBe(state.streak.todayCount + 1)
    expect(await first.undo()).toBe(true)
    expect(map.get('a')).toEqual(original)
    expect(useStudyState.getState().streak).toEqual(state.streak)
    expect(await first.undo()).toBe(false)
    const second = await state.rateQuestion('a', 'review')
    expect(map.get('a')?.reviewCount).toBe(1)
    expect(await second.undo()).toBe(true)
  })

  it('undo of a first answer removes the record without clobbering a newer mark', async () => {
    const { rateQuestion, setStatus } = useStudyState.getState()
    const first = await rateQuestion('b', 'mastered')
    expect(await first.undo()).toBe(true)
    expect(map.has('b')).toBe(false)
    const second = await rateQuestion('b', 'mastered')
    await setStatus('b', 'review')
    expect(await second.undo()).toBe(false)
    expect(map.get('b')?.status).toBe('review')
  })

  it('a rejected storage write leaves the current question and counters untouched', async () => {
    const state = useStudyState.getState()
    const { records } = memoryRecords()
    records.put = async () => {
      throw new Error('quota')
    }
    setDataSource({ ...localDataSource, records })
    await expect(state.rateQuestion('b', 'review')).rejects.toThrow('quota')
    expect(useStudyState.getState().records).toEqual(state.records)
    expect(useStudyState.getState().streak).toEqual(state.streak)
  })

  it('clears a single record and resets everything', async () => {
    await useStudyState.getState().clearRecord('a')
    expect(useStudyState.getState().getStatus('a')).toBe('unlearned')
    expect(map.has('a')).toBe(false)

    await useStudyState.getState().setStatus('c', 'mastered')
    await useStudyState.getState().resetAll()
    expect(useStudyState.getState().records).toEqual({})
    expect(map.size).toBe(0)
  })

  it('toggles category visibility', () => {
    const { toggleCategoryVisibility } = useStudyState.getState()
    toggleCategoryVisibility('Java')
    expect(useStudyState.getState().isCategoryHidden('Java')).toBe(true)
    toggleCategoryVisibility('Java')
    expect(useStudyState.getState().isCategoryHidden('Java')).toBe(false)
  })
})
