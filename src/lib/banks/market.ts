/**
 * The bank market: GitHub repositories with the topic `iface-bank`.
 *
 * Search goes to iFace's cached proxy (`api/market`) first and to the GitHub search API when the
 * proxy is missing (self-hosted, `bun dev`). Both answer in GitHub's shape, mapped here.
 * `public/market/curation.json` pins featured banks and hides blocked ones.
 */
import { type Fetch, marketEndpoint, RemoteError } from './remote'

export const MARKET_TOPIC = 'iface-bank'
export const MARKET_PAGE_SIZE = 30

export type MarketSort = 'stars' | 'updated'

export interface MarketItem {
  owner: string
  repo: string
  /** `owner/repo` */
  fullName: string
  description: string | null
  avatarUrl: string | null
  htmlUrl: string
  stars: number
  /** Last push, ISO time. */
  pushedAt: string | null
  /** SPDX id from GitHub's license detection, or null. */
  license: string | null
  topics: string[]
  featured: boolean
}

export interface MarketPage {
  total: number
  items: MarketItem[]
}

export interface Curation {
  /** `owner/repo`, shown first in this order. */
  featured: string[]
  blocked: { repo: string; reason: string }[]
}

interface GithubRepo {
  full_name?: string
  name?: string
  owner?: { login?: string; avatar_url?: string }
  description?: string | null
  html_url?: string
  stargazers_count?: number
  pushed_at?: string | null
  license?: { spdx_id?: string | null } | null
  topics?: string[]
}

/** GitHub (or proxy) search JSON → market items. Entries without a proper name are dropped. */
export function mapSearchResult(data: unknown): MarketPage {
  const value = (data ?? {}) as { total_count?: unknown; items?: unknown }
  const items = Array.isArray(value.items) ? (value.items as GithubRepo[]) : []
  const mapped = items.flatMap((item): MarketItem[] => {
    const [owner, repo] = (item.full_name ?? '').split('/')
    if (!owner || !repo) return []
    const license = item.license?.spdx_id
    return [
      {
        owner,
        repo,
        fullName: `${owner}/${repo}`,
        description: item.description?.trim() || null,
        avatarUrl: item.owner?.avatar_url ?? null,
        htmlUrl: item.html_url ?? `https://github.com/${owner}/${repo}`,
        stars: typeof item.stargazers_count === 'number' ? item.stargazers_count : 0,
        pushedAt: item.pushed_at ?? null,
        license: license && license !== 'NOASSERTION' ? license : null,
        topics: Array.isArray(item.topics) ? item.topics : [],
        featured: false,
      },
    ]
  })
  const total = typeof value.total_count === 'number' ? value.total_count : mapped.length
  return { total, items: mapped }
}

const sameRepo = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export function blockedReason(curation: Curation, fullName: string): string | null {
  return curation.blocked.find((entry) => sameRepo(entry.repo, fullName))?.reason ?? null
}

/** Drops blocked banks and moves featured ones to the front, in curation order. */
export function applyCuration(items: MarketItem[], curation: Curation): MarketItem[] {
  const visible = items.filter((item) => blockedReason(curation, item.fullName) === null)
  const rank = (item: MarketItem) => {
    const index = curation.featured.findIndex((name) => sameRepo(name, item.fullName))
    return index === -1 ? Number.POSITIVE_INFINITY : index
  }
  return visible
    .map((item) => ({ ...item, featured: rank(item) !== Number.POSITIVE_INFINITY }))
    .sort((a, b) => rank(a) - rank(b))
}

export function parseCuration(data: unknown): Curation {
  const value = (data ?? {}) as { featured?: unknown; blocked?: unknown }
  const featured = Array.isArray(value.featured)
    ? value.featured.filter((name): name is string => typeof name === 'string')
    : []
  const blocked = Array.isArray(value.blocked)
    ? value.blocked.flatMap((entry) => {
        const e = (entry ?? {}) as { repo?: unknown; reason?: unknown }
        return typeof e.repo === 'string'
          ? [{ repo: e.repo, reason: typeof e.reason === 'string' ? e.reason : '已被屏蔽' }]
          : []
      })
    : []
  return { featured, blocked }
}

const EMPTY_CURATION: Curation = { featured: [], blocked: [] }
let curationRequest: Promise<Curation> | null = null

/** The curation list shipped with this deployment; empty when it can't be read. */
export function loadCuration(fetcher: Fetch = fetch): Promise<Curation> {
  curationRequest ??= fetcher('/market/curation.json')
    .then((response) => (response.ok ? response.json() : null))
    .then(parseCuration)
    .catch(() => {
      curationRequest = null
      return EMPTY_CURATION
    })
  return curationRequest
}

export function searchParams(q: string, sort: MarketSort, page: number): URLSearchParams {
  return new URLSearchParams({ q: q.trim(), sort, page: String(page) })
}

function githubQuery(q: string): string {
  return [q.replace(/\s+/g, ' ').trim(), `topic:${MARKET_TOPIC}`, 'fork:false', 'archived:false']
    .filter(Boolean)
    .join(' ')
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 403 || response.status === 429) {
    throw new RemoteError('GitHub 搜索次数超过限制，请过一分钟再试')
  }
  if (!response.ok) throw new RemoteError(`搜索失败（HTTP ${response.status}）`)
  return response.json()
}

/** One page of market search results (before curation). */
export async function searchMarket(
  { q = '', sort = 'stars', page = 1 }: { q?: string; sort?: MarketSort; page?: number },
  fetcher: Fetch = fetch,
): Promise<MarketPage> {
  const endpoint = marketEndpoint()
  if (endpoint) {
    let response: Response | null = null
    try {
      response = await fetcher(`${endpoint}?${searchParams(q, sort, page)}`)
    } catch {
      // Offline or blocked: GitHub below gives the clearer error.
    }
    if (response?.headers.get('x-iface-market') === '1') {
      // A rate limit on the proxy means GitHub would refuse us too; other failures fall through.
      if (response.ok || response.status === 429) return mapSearchResult(await readJson(response))
    }
  }
  const params = new URLSearchParams({
    q: githubQuery(q),
    sort,
    order: 'desc',
    per_page: String(MARKET_PAGE_SIZE),
    page: String(page),
  })
  let response: Response
  try {
    response = await fetcher(`https://api.github.com/search/repositories?${params}`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
  } catch {
    throw new RemoteError('网络错误：无法访问 GitHub')
  }
  return mapSearchResult(await readJson(response))
}

/** In-app path of a bank's market page; also the link authors share. */
export function marketPath(owner: string, repo: string): string {
  return `/market/gh/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
}
