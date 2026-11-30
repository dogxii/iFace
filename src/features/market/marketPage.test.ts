import { describe, expect, it } from 'vitest'
import type { ResolvedBank } from '@/data/bank/validate'
import type { InstallPlan } from '@/lib/banks/install'
import type { InstalledBank } from '@/types'
import {
  buildMarketParams,
  compactCount,
  difficultyCounts,
  installAction,
  installedRepo,
  parseMarketQuery,
  updatedLabel,
} from './marketPage'

const NOW = Date.parse('2026-11-30T12:00:00Z')

describe('market query', () => {
  it('round-trips through the URL and drops defaults', () => {
    expect(parseMarketQuery(new URLSearchParams('q=%20go%20&sort=updated'))).toEqual({
      q: 'go',
      sort: 'updated',
    })
    expect(parseMarketQuery(new URLSearchParams('sort=nope'))).toEqual({ q: '', sort: 'stars' })
    expect(buildMarketParams({ q: ' ', sort: 'stars' }).toString()).toBe('')
    expect(buildMarketParams({ q: 'go', sort: 'updated' }).toString()).toBe('q=go&sort=updated')
  })
})

it('finds the installed copy of a repository, ignoring case', () => {
  const bank = { id: 'gh.dogxi.go' } as InstalledBank
  expect(installedRepo([bank], 'Dogxi', 'Go')).toBe(bank)
  expect(installedRepo([bank], 'dogxi', 'rust')).toBeUndefined()
  expect(installedRepo([bank], '-', '')).toBeUndefined()
})

it('labels update times', () => {
  expect(updatedLabel('2026-11-27T12:00:00Z', NOW)).toBe('3 天前')
  expect(updatedLabel('2025-03-01T00:00:00Z', NOW)).toBe('2025年3月')
  expect(updatedLabel(null, NOW)).toBeNull()
  expect(updatedLabel('soon', NOW)).toBeNull()
})

it('shortens star counts', () => {
  expect(compactCount(999)).toBe('999')
  expect(compactCount(1000)).toBe('1k')
  expect(compactCount(1540)).toBe('1.5k')
  expect(compactCount(23_456)).toBe('23k')
})

it('counts questions per difficulty', () => {
  const bank = {
    modules: [
      { questions: [{ difficulty: 1 }, { difficulty: 3 }] },
      { questions: [{ difficulty: 3 }] },
    ],
  } as unknown as ResolvedBank
  expect(difficultyCounts(bank)).toEqual([1, 0, 2])
})

describe('installAction', () => {
  const resolved = { version: '1.0.0' } as ResolvedBank
  const github = (sha: string) => ({ kind: 'github', owner: 'a', repo: 'b', sha }) as const
  const plan = (patch: Partial<InstallPlan>, bank: ResolvedBank | null = resolved) =>
    ({
      remote: { origin: github('new'), validation: { bank, issues: [] } },
      removedWithData: 0,
      errors: [],
      warnings: [],
      ...patch,
    }) as InstallPlan

  it('installs, updates or reports the current version', () => {
    expect(installAction(plan({}))).toBe('install')
    expect(installAction(plan({}, null))).toBe('invalid')
    const previous = (sha: string) => ({ origin: github(sha), version: '1.0.0' }) as InstalledBank
    expect(installAction(plan({ previous: previous('old') }))).toBe('update')
    expect(installAction(plan({ previous: previous('new') }))).toBe('current')
  })

  it('compares link banks by content', () => {
    const url = { kind: 'url', url: 'https://x/b.json' } as const
    const previous = { origin: url, version: '1.0.0' } as InstalledBank
    const same = { added: [], changed: [], removed: [], unchanged: 3 }
    const base = { remote: { origin: url, validation: { bank: resolved, issues: [] } } }
    expect(installAction(plan({ ...base, previous, diff: same } as never))).toBe('current')
    expect(
      installAction(plan({ ...base, previous, diff: { ...same, added: ['x'] } } as never)),
    ).toBe('update')
  })
})
