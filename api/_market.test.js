import { describe, expect, it } from 'vitest'
import {
  contentTypeFor,
  parseFileRef,
  parseRepo,
  searchPage,
  searchQuery,
  searchSort,
  trimSearchResult,
} from './_market.js'

const SHA = 'a'.repeat(40)

describe('parseRepo', () => {
  it('accepts owner/repo and rejects anything else', () => {
    expect(parseRepo('dogxii/iface-bank-go')).toEqual({ owner: 'dogxii', repo: 'iface-bank-go' })
    expect(parseRepo('dogxii')).toBeNull()
    expect(parseRepo('a/b/c')).toBeNull()
    expect(parseRepo('a/..')).toBeNull()
    expect(parseRepo('a b/c')).toBeNull()
    expect(parseRepo(undefined)).toBeNull()
  })
})

describe('parseFileRef', () => {
  it('reads owner, repo, sha and path', () => {
    expect(parseFileRef(`o/r@${SHA}/questions/a.md`)).toEqual({
      owner: 'o',
      repo: 'r',
      sha: SHA,
      path: 'questions/a.md',
    })
  })

  it('only serves bank files at a full commit sha', () => {
    expect(parseFileRef(`o/r@main/iface-bank.json`)).toBeNull()
    expect(parseFileRef(`o/r@${SHA}/../secret.json`)).toBeNull()
    expect(parseFileRef(`o/r@${SHA}/.github/x.json`)).toBeNull()
    expect(parseFileRef(`o/r@${SHA}/a//b.json`)).toBeNull()
    expect(parseFileRef(`o/r@${SHA}/script.js`)).toBeNull()
    expect(parseFileRef(`o/r@${SHA}`)).toBeNull()
  })
})

describe('search parameters', () => {
  it('always restricts to the bank topic and skips forks and archives', () => {
    expect(searchQuery('  go   并发 ')).toBe('go 并发 topic:iface-bank fork:false archived:false')
    expect(searchQuery(undefined)).toBe('topic:iface-bank fork:false archived:false')
  })

  it('falls back to safe defaults', () => {
    expect(searchSort('updated')).toBe('updated')
    expect(searchSort('anything')).toBe('stars')
    expect(searchPage('3')).toBe(3)
    expect(searchPage('0')).toBe(1)
    expect(searchPage('999')).toBe(1)
    expect(searchPage('x')).toBe(1)
  })
})

describe('trimSearchResult', () => {
  it('keeps the fields the market shows', () => {
    const trimmed = trimSearchResult({
      total_count: 1,
      items: [
        {
          full_name: 'o/r',
          name: 'r',
          owner: { login: 'o', avatar_url: 'https://a', id: 1 },
          description: 'Go 题库',
          html_url: 'https://github.com/o/r',
          stargazers_count: 12,
          pushed_at: '2026-11-01T00:00:00Z',
          license: { spdx_id: 'MIT', name: 'MIT License' },
          topics: ['iface-bank'],
          default_branch: 'main',
          size: 999,
        },
      ],
    })
    expect(trimmed.items[0]).toEqual({
      full_name: 'o/r',
      name: 'r',
      owner: { login: 'o', avatar_url: 'https://a' },
      description: 'Go 题库',
      html_url: 'https://github.com/o/r',
      stargazers_count: 12,
      pushed_at: '2026-11-01T00:00:00Z',
      license: { spdx_id: 'MIT' },
      topics: ['iface-bank'],
      default_branch: 'main',
    })
    expect(trimSearchResult(null)).toEqual({ total_count: 0, items: [] })
  })
})

it('serves Markdown and JSON with the right type', () => {
  expect(contentTypeFor('a.md')).toMatch(/markdown/)
  expect(contentTypeFor('a.json')).toMatch(/json/)
})
