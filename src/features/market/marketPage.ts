import { githubBankId } from '@/data/bank/ids'
import type { ResolvedBank } from '@/data/bank/validate'
import { relativeTime } from '@/features/question-list/listQuery'
import type { InstallPlan } from '@/lib/banks/install'
import type { MarketSort } from '@/lib/banks/market'
import type { InstalledBank } from '@/types'

export interface MarketQuery {
  q: string
  sort: MarketSort
}

export function parseMarketQuery(params: URLSearchParams): MarketQuery {
  return {
    q: params.get('q')?.trim() ?? '',
    sort: params.get('sort') === 'updated' ? 'updated' : 'stars',
  }
}

export function buildMarketParams({ q, sort }: MarketQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  if (sort !== 'stars') params.set('sort', sort)
  return params
}

/** The installed copy of a GitHub bank, if any. */
export function installedRepo(
  banks: InstalledBank[],
  owner: string,
  repo: string,
): InstalledBank | undefined {
  let id: string
  try {
    id = githubBankId(owner, repo)
  } catch {
    return undefined
  }
  return banks.find((bank) => bank.id === id)
}

/** "3 天前", or the date with its year once it is not this year. */
export function updatedLabel(iso: string | null, now: number): string | null {
  if (!iso) return null
  const time = Date.parse(iso)
  if (Number.isNaN(time)) return null
  const date = new Date(time)
  if (now - time >= 30 * 24 * 3_600_000 && date.getFullYear() !== new Date(now).getFullYear()) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月`
  }
  return relativeTime(time, now)
}

export function compactCount(value: number): string {
  if (value < 1000) return String(value)
  return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`
}

/** Questions per difficulty, index 0 = 初级. */
export function difficultyCounts(bank: ResolvedBank): [number, number, number] {
  const counts: [number, number, number] = [0, 0, 0]
  for (const mod of bank.modules) {
    for (const question of mod.questions) {
      const index = Math.min(Math.max(question.difficulty, 1), 3) - 1
      counts[index]++
    }
  }
  return counts
}

export type InstallAction = 'install' | 'update' | 'current' | 'invalid'

/** What the install button on a bank page should do. */
export function installAction(plan: InstallPlan): InstallAction {
  const bank = plan.remote.validation.bank
  if (!bank) return 'invalid'
  const { previous, remote, diff } = plan
  if (!previous) return 'install'
  if (previous.origin.kind === 'github' && remote.origin.kind === 'github') {
    return previous.origin.sha === remote.origin.sha ? 'current' : 'update'
  }
  const unchanged =
    diff !== undefined &&
    diff.added.length + diff.changed.length + diff.removed.length === 0 &&
    previous.version === bank.version
  return unchanged ? 'current' : 'update'
}
