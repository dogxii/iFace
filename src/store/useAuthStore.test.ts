import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildGitHubOAuthUrl } from './useAuthStore'

describe('buildGitHubOAuthUrl', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('draws the CSRF state from the crypto RNG, not Math.random', () => {
    vi.stubEnv('VITE_GITHUB_CLIENT_ID', 'test-client')
    const store = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      setItem: (k: string, v: string) => void store.set(k, v),
    })
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random must not be used for the OAuth state')
    })

    const url = new URL(buildGitHubOAuthUrl())
    const state = url.searchParams.get('state')

    expect(state).toMatch(/^[0-9a-f]{32}$/)
    expect(store.get('iface_oauth_state')).toBe(state)
  })
})
