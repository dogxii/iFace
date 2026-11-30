/**
 * Vercel Serverless Function: the question bank market.
 *
 * A thin, cached proxy in front of GitHub so the market works without hitting GitHub's
 * anonymous rate limits, and from networks where GitHub itself is slow or blocked:
 *
 *   GET /api/market?q=&sort=stars|updated&page=   search repositories with topic `iface-bank`
 *   GET /api/market?repo=owner/repo                latest commit sha of the default branch
 *   GET /api/market?file=owner/repo@<sha>/<path>   one bank file (.json / .md, ≤ 5 MB) at a commit
 *
 * Nothing is stored and nothing about the caller is logged. Every response carries
 * `X-IFace-Market: 1` so the app can tell it apart from the SPA fallback page.
 *
 * Environment variables (Vercel project settings):
 *   GITHUB_MARKET_TOKEN  optional; a fine-grained token with no repository access. Raises the
 *                        search rate limit. Without it the function still works, just sooner
 *                        rate limited.
 */
import {
  contentTypeFor,
  MAX_FILE_BYTES,
  PER_PAGE,
  parseFileRef,
  parseRepo,
  searchPage,
  searchQuery,
  searchSort,
  trimSearchResult,
} from './_market.js'

const TEN_MINUTES = 'public, s-maxage=600, stale-while-revalidate=86400'
const ONE_YEAR = 'public, max-age=31536000, s-maxage=31536000, immutable'

function githubHeaders(accept = 'application/vnd.github+json') {
  const headers = {
    Accept: accept,
    'User-Agent': 'iface-market',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  const token = process.env.GITHUB_MARKET_TOKEN
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

function fail(res, status, error) {
  res.setHeader('Cache-Control', status === 404 ? TEN_MINUTES : 'no-store')
  return res.status(status).json({ error })
}

/** Maps a failed GitHub response onto ours: 404 stays 404, rate limits become 429. */
function upstreamFailure(res, upstream) {
  if (upstream.status === 404 || upstream.status === 422) return fail(res, 404, 'not_found')
  if (upstream.status === 403 || upstream.status === 429) return fail(res, 429, 'rate_limited')
  return fail(res, 502, `github_${upstream.status}`)
}

async function search(req, res) {
  const params = new URLSearchParams({
    q: searchQuery(req.query.q),
    sort: searchSort(req.query.sort),
    order: 'desc',
    per_page: String(PER_PAGE),
    page: String(searchPage(req.query.page)),
  })
  const upstream = await fetch(`https://api.github.com/search/repositories?${params}`, {
    headers: githubHeaders(),
  })
  if (!upstream.ok) return upstreamFailure(res, upstream)
  res.setHeader('Cache-Control', TEN_MINUTES)
  return res.status(200).json(trimSearchResult(await upstream.json()))
}

async function latestSha(res, value) {
  const repo = parseRepo(value)
  if (!repo) return fail(res, 400, 'bad_repo')
  const upstream = await fetch(
    `https://api.github.com/repos/${repo.owner}/${repo.repo}/commits/HEAD`,
    { headers: githubHeaders('application/vnd.github.sha') },
  )
  if (!upstream.ok) return upstreamFailure(res, upstream)
  const sha = (await upstream.text()).trim()
  if (!/^[0-9a-f]{40}$/.test(sha)) return fail(res, 502, 'bad_sha')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600')
  return res.status(200).json({ sha })
}

async function file(res, value) {
  const ref = parseFileRef(value)
  if (!ref) return fail(res, 400, 'bad_file')
  const path = ref.path.split('/').map(encodeURIComponent).join('/')
  const upstream = await fetch(
    `https://raw.githubusercontent.com/${ref.owner}/${ref.repo}/${ref.sha}/${path}`,
    { headers: { 'User-Agent': 'iface-market' } },
  )
  if (!upstream.ok) return upstreamFailure(res, upstream)
  const declared = Number(upstream.headers.get('content-length') ?? 0)
  if (declared > MAX_FILE_BYTES) return fail(res, 413, 'too_large')
  const body = await upstream.text()
  if (Buffer.byteLength(body) > MAX_FILE_BYTES) return fail(res, 413, 'too_large')
  // The sha pins the content, so it never changes.
  res.setHeader('Cache-Control', ONE_YEAR)
  res.setHeader('Content-Type', contentTypeFor(ref.path))
  return res.status(200).send(body)
}

export default async function handler(req, res) {
  res.setHeader('X-IFace-Market', '1')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method !== 'GET') return fail(res, 405, 'method_not_allowed')
  try {
    if (req.query.file !== undefined) return await file(res, req.query.file)
    if (req.query.repo !== undefined) return await latestSha(res, req.query.repo)
    return await search(req, res)
  } catch (error) {
    console.error('[market] upstream error:', error instanceof Error ? error.message : error)
    return fail(res, 502, 'upstream_error')
  }
}
