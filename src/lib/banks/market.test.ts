import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  applyCuration,
  blockedReason,
  type MarketItem,
  mapSearchResult,
  marketPath,
  parseCuration,
  searchMarket,
} from './market'
import type { Fetch } from './remote'

vi.mock('./remote', async (importOriginal) => importOriginal())

const repo = (fullName: string, stars = 0) => ({
  full_name: fullName,
  owner: { login: fullName.split('/')[0], avatar_url: 'https://avatars/x' },
  description: ` ${fullName} 题库 `,
  html_url: `https://github.com/${fullName}`,
  stargazers_count: stars,
  pushed_at: '2026-11-01T00:00:00Z',
  license: { spdx_id: 'NOASSERTION' },
  topics: ['iface-bank'],
})

describe('mapSearchResult', () => {
  it('maps GitHub repositories and drops malformed ones', () => {
    const page = mapSearchResult({ total_count: 2, items: [repo('a/go', 3), { full_name: 'x' }] })
    expect(page.total).toBe(2)
    expect(page.items).toHaveLength(1)
    expect(page.items[0]).toMatchObject({
      owner: 'a',
      repo: 'go',
      fullName: 'a/go',
      description: 'a/go 题库',
      stars: 3,
      license: null,
      featured: false,
    })
    expect(mapSearchResult(undefined)).toEqual({ total: 0, items: [] })
  })
})

describe('curation', () => {
  const items = mapSearchResult({
    items: [repo('a/one', 9), repo('b/two', 5), repo('c/three', 1)],
  }).items

  it('hides blocked banks and pins featured ones in order', () => {
    const curation = parseCuration({
      featured: ['C/Three'],
      blocked: [{ repo: 'b/two', reason: '侵权' }],
    })
    const result = applyCuration(items, curation)
    expect(result.map((item: MarketItem) => item.fullName)).toEqual(['c/three', 'a/one'])
    expect(result[0].featured).toBe(true)
    expect(blockedReason(curation, 'B/TWO')).toBe('侵权')
  })

  it('tolerates a broken curation file', () => {
    expect(parseCuration({ featured: [1, 'a/b'], blocked: [{}, { repo: 'x/y' }] })).toEqual({
      featured: ['a/b'],
      blocked: [{ repo: 'x/y', reason: '已被屏蔽' }],
    })
    expect(parseCuration(null)).toEqual({ featured: [], blocked: [] })
  })
})

describe('searchMarket', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('asks GitHub directly outside a deployment, restricted to the bank topic', async () => {
    const requested: string[] = []
    const fetcher: Fetch = async (input) => {
      requested.push(String(input))
      return Response.json({ total_count: 1, items: [repo('a/go')] })
    }
    const page = await searchMarket({ q: ' go ', sort: 'updated', page: 2 }, fetcher)
    expect(page.items[0].fullName).toBe('a/go')
    const url = new URL(requested[0])
    expect(url.host).toBe('api.github.com')
    expect(url.searchParams.get('q')).toBe('go topic:iface-bank fork:false archived:false')
    expect(url.searchParams.get('sort')).toBe('updated')
    expect(url.searchParams.get('page')).toBe('2')
  })

  it('prefers the proxy and skips it when it is only the SPA fallback', async () => {
    vi.stubGlobal('location', { origin: 'https://face.example' })
    const proxied: Fetch = async () =>
      Response.json({ items: [repo('p/x')] }, { headers: { 'X-IFace-Market': '1' } })
    expect((await searchMarket({}, proxied)).items[0].fullName).toBe('p/x')

    const requested: string[] = []
    const spa: Fetch = async (input) => {
      requested.push(String(input))
      return String(input).includes('/api/market')
        ? new Response('<!doctype html>')
        : Response.json({ items: [repo('g/y')] })
    }
    expect((await searchMarket({}, spa)).items[0].fullName).toBe('g/y')
    expect(requested).toHaveLength(2)
  })

  it('reports rate limits in words', async () => {
    const limited: Fetch = async () => new Response('', { status: 403 })
    await expect(searchMarket({}, limited)).rejects.toThrow('超过限制')
  })
})

it('builds share paths', () => {
  expect(marketPath('a b', 'c')).toBe('/market/gh/a%20b/c')
})
