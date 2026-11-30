/**
 * Pure helpers for api/market.js (files starting with `_` are not deployed as functions).
 * Kept free of I/O so they can be unit tested.
 */

export const MARKET_TOPIC = 'iface-bank'
export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const PER_PAGE = 30

const NAME = /^[A-Za-z0-9_.-]{1,100}$/
const SHA = /^[0-9a-f]{40}$/

/** `owner/repo` → `{ owner, repo }`, or null when either part is not a valid GitHub name. */
export function parseRepo(value) {
  if (typeof value !== 'string') return null
  const [owner, repo, ...rest] = value.split('/')
  if (rest.length > 0 || !NAME.test(owner ?? '') || !NAME.test(repo ?? '')) return null
  if (owner.startsWith('.') || repo.startsWith('.')) return null
  return { owner, repo }
}

/**
 * `owner/repo@<40-hex sha>/<path>` → parts, or null. Only `.json` / `.md` files, no `..`,
 * hidden or empty path segments: the proxy serves bank files and nothing else.
 */
export function parseFileRef(value) {
  if (typeof value !== 'string') return null
  const match = /^([^/@]+)\/([^/@]+)@([0-9a-f]{40})\/(.+)$/.exec(value)
  if (!match) return null
  const repo = parseRepo(`${match[1]}/${match[2]}`)
  if (!repo || !SHA.test(match[3])) return null
  const path = match[4]
  const segments = path.split('/')
  if (segments.some((s) => s === '' || s === '.' || s === '..' || s.startsWith('.'))) return null
  if (!/\.(json|md)$/i.test(path)) return null
  return { ...repo, sha: match[3], path }
}

/** GitHub search query for bank repositories, with the user's words (trimmed, ≤ 100 chars). */
export function searchQuery(q) {
  const words = typeof q === 'string' ? q.replace(/\s+/g, ' ').trim().slice(0, 100) : ''
  return [words, `topic:${MARKET_TOPIC}`, 'fork:false', 'archived:false'].filter(Boolean).join(' ')
}

export function searchSort(value) {
  return value === 'updated' ? 'updated' : 'stars'
}

export function searchPage(value) {
  const page = Number.parseInt(String(value ?? '1'), 10)
  // GitHub search returns at most 1000 results.
  return Number.isFinite(page) && page >= 1 && page <= 1000 / PER_PAGE ? page : 1
}

/** Keeps only the repository fields the market uses, under GitHub's own names. */
export function trimSearchResult(data) {
  const items = Array.isArray(data?.items) ? data.items : []
  return {
    total_count: typeof data?.total_count === 'number' ? data.total_count : items.length,
    items: items.map((item) => ({
      full_name: item.full_name,
      name: item.name,
      owner: { login: item.owner?.login, avatar_url: item.owner?.avatar_url },
      description: item.description ?? null,
      html_url: item.html_url,
      stargazers_count: item.stargazers_count ?? 0,
      pushed_at: item.pushed_at ?? item.updated_at ?? null,
      license: item.license ? { spdx_id: item.license.spdx_id } : null,
      topics: Array.isArray(item.topics) ? item.topics : [],
      default_branch: item.default_branch,
    })),
  }
}

export function contentTypeFor(path) {
  return /\.md$/i.test(path) ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8'
}
