import { ArrowUpCircle, Check, ExternalLink, Library, Search, Star } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { REPO_URL } from '@/features/settings/about'
import { useDelayedFlag } from '@/hooks/useDelayedFlag'
import { restoreOfficialBank } from '@/lib/banks/local'
import {
  applyCuration,
  loadCuration,
  type MarketItem,
  type MarketPage as MarketResults,
  marketPath,
  searchMarket,
} from '@/lib/banks/market'
import { fetchOfficialIndex, type OfficialBankEntry } from '@/lib/banks/official'
import { initLibraryStore, useLibraryState } from '@/store/useLibraryStore'
import type { InstalledBank } from '@/types'
import {
  Box,
  Button,
  Callout,
  EmptyState,
  Input,
  Page,
  PageTitle,
  Select,
  Skeleton,
  Tag,
  toast,
} from '@/ui'
import {
  buildMarketParams,
  compactCount,
  installedRepo,
  type MarketQuery,
  parseMarketQuery,
  updatedLabel,
} from './marketPage'

const SORT_OPTIONS = [
  { value: 'stars', label: 'Star 最多' },
  { value: 'updated', label: '最近更新' },
]

interface Results extends MarketResults {
  page: number
}

/** Results per query, so going back from a bank page shows the list instantly. */
const resultCache = new Map<string, Results>()

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function useMarketSearch({ q, sort }: MarketQuery) {
  const key = `${sort}:${q}`
  const [results, setResults] = useState<Results | null>(() => resultCache.get(key) ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt re-runs a failed search
  useEffect(() => {
    const cached = resultCache.get(key)
    setResults(cached ?? null)
    setError(null)
    if (cached) return
    let cancelled = false
    setLoading(true)
    Promise.all([searchMarket({ q, sort, page: 1 }), loadCuration()])
      .then(([page, curation]) => {
        if (cancelled) return
        const next = { total: page.total, items: applyCuration(page.items, curation), page: 1 }
        resultCache.set(key, next)
        setResults(next)
      })
      .catch((reason) => !cancelled && setError(errorMessage(reason)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [key, attempt])

  const loadMore = useCallback(async () => {
    const current = resultCache.get(key)
    if (!current) return
    setLoading(true)
    try {
      const [page, curation] = await Promise.all([
        searchMarket({ q, sort, page: current.page + 1 }),
        loadCuration(),
      ])
      const seen = new Set(current.items.map((item) => item.fullName))
      const items = applyCuration(
        [...current.items, ...page.items.filter((item) => !seen.has(item.fullName))],
        curation,
      )
      const next = { total: page.total, items, page: current.page + 1 }
      resultCache.set(key, next)
      setResults(next)
    } catch (reason) {
      toast.error('加载失败', { description: errorMessage(reason) })
    } finally {
      setLoading(false)
    }
  }, [key, q, sort])

  return { results, loading, error, loadMore, retry: () => setAttempt((n) => n + 1) }
}

export default function MarketPage() {
  const [params, setParams] = useSearchParams()
  const query = parseMarketQuery(params)
  const [draft, setDraft] = useState(query.q)
  const banks = useLibraryState((s) => s.banks)
  const { results, loading, error, loadMore, retry } = useMarketSearch(query)
  const showSkeleton = useDelayedFlag(loading && !results)

  useEffect(() => {
    void initLibraryStore()
  }, [])

  // Keep the box in sync when the query changes through history.
  useEffect(() => setDraft(query.q), [query.q])

  const update = (patch: Partial<MarketQuery>) =>
    setParams(buildMarketParams({ ...query, ...patch }), { replace: true })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    update({ q: draft })
  }

  return (
    <Page>
      <PageTitle
        title="题库市场"
        description="GitHub 上带 iface-bank 主题的公开题库，安装前可以先看看题目。"
        actions={
          <Button asChild>
            <Link to="/banks">
              <Library />
              题库管理
            </Link>
          </Button>
        }
      />

      <form onSubmit={submit} className="mt-6 flex gap-2">
        <Input
          size="lg"
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="搜索题库名称、描述，例如 Go、算法、前端"
          aria-label="搜索题库"
          leading={<Search />}
          className="min-w-0 flex-1"
        />
        <Select
          value={query.sort}
          onValueChange={(sort) => update({ sort: sort as MarketQuery['sort'] })}
          options={SORT_OPTIONS}
          label="排序"
          className="h-10 shrink-0"
        />
      </form>

      {query.q ? null : <OfficialBanks banks={banks} />}

      <section className="mt-8" aria-label="社区题库">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-fg">
            {query.q ? `“${query.q}” 的搜索结果` : '社区题库'}
          </h2>
          {results ? (
            <span className="text-xs text-fg-subtle tabular-nums">共 {results.total} 个</span>
          ) : null}
        </div>

        {error ? (
          <Callout tone="danger" title="题库市场暂时打不开">
            <p>{error}</p>
            <Button size="sm" variant="secondary" className="mt-2" onClick={retry}>
              重试
            </Button>
          </Callout>
        ) : results ? (
          results.items.length === 0 ? (
            <EmptyState
              icon={<Search />}
              title={query.q ? '没有找到相关题库' : '还没有社区题库'}
              description="题库作者给 GitHub 仓库加上 topic「iface-bank」后会出现在这里。"
              action={
                <Button asChild variant="secondary">
                  <Link to="/banks">发布自己的题库</Link>
                </Button>
              }
            />
          ) : (
            <>
              <ul className="grid gap-3 md:grid-cols-2">
                {results.items.map((item) => (
                  <li key={item.fullName}>
                    <MarketCard
                      item={item}
                      installed={installedRepo(banks, item.owner, item.repo)}
                    />
                  </li>
                ))}
              </ul>
              {results.items.length < Math.min(results.total, 1000) ? (
                <div className="mt-4 flex justify-center">
                  <Button variant="secondary" loading={loading} onClick={() => void loadMore()}>
                    加载更多
                  </Button>
                </div>
              ) : null}
            </>
          )
        ) : showSkeleton ? (
          <ul className="grid gap-3 md:grid-cols-2" aria-label="加载中">
            {[0, 1, 2, 3].map((n) => (
              <li key={n}>
                <Skeleton className="h-[124px] rounded-card" />
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </Page>
  )
}

function MarketCard({ item, installed }: { item: MarketItem; installed?: InstalledBank }) {
  const updated = updatedLabel(item.pushedAt, Date.now())
  return (
    <Link
      to={marketPath(item.owner, item.repo)}
      className="flex h-full flex-col gap-2 rounded-card border border-line bg-canvas p-4 shadow-card transition-[box-shadow,border-color] outline-none hover:border-line-strong hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-2.5">
        {item.avatarUrl ? (
          <img
            src={`${item.avatarUrl}${item.avatarUrl.includes('?') ? '&' : '?'}s=64`}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-6 shrink-0 rounded-full bg-muted"
          />
        ) : null}
        <p className="min-w-0 flex-1 truncate text-sm">
          <span className="text-fg-muted">{item.owner} / </span>
          <span className="font-semibold text-fg">{item.repo}</span>
        </p>
        {item.featured ? <Tag variant="accent">精选</Tag> : null}
        {installed ? (
          installed.latest ? (
            <Tag variant="warning">
              <ArrowUpCircle className="size-3" />
              有更新
            </Tag>
          ) : (
            <Tag variant="success">
              <Check className="size-3" />
              已安装
            </Tag>
          )
        ) : null}
      </div>
      <p className="line-clamp-2 min-h-10 text-sm leading-5 text-fg-muted">
        {item.description ?? '没有描述'}
      </p>
      <p className="mt-auto flex items-center gap-3 text-xs text-fg-subtle tabular-nums">
        <span className="flex items-center gap-1">
          <Star className="size-3.5" />
          {compactCount(item.stars)}
        </span>
        {updated ? <span>{updated}更新</span> : null}
        {item.license ? <span>{item.license}</span> : null}
      </p>
    </Link>
  )
}

function OfficialBanks({ banks }: { banks: InstalledBank[] }) {
  const [entries, setEntries] = useState<OfficialBankEntry[]>([])
  const [installing, setInstalling] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchOfficialIndex()
      .then((list) => !cancelled && setEntries(list))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  if (entries.length === 0) return null

  const install = async (entry: OfficialBankEntry) => {
    setInstalling(entry.id)
    try {
      await restoreOfficialBank(entry.id)
      toast.success(`已安装「${entry.name}」`)
    } catch (error) {
      toast.error('安装失败', { description: errorMessage(error) })
    } finally {
      setInstalling(null)
    }
  }

  return (
    <section className="mt-8" aria-label="官方题库">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-fg">官方题库</h2>
        <a
          href={`${REPO_URL}/tree/main/banks/official`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-fg-subtle hover:text-fg"
        >
          参与维护
          <ExternalLink className="size-3" />
        </a>
      </div>
      <Box>
        <ul className="grid divide-line max-sm:divide-y sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => {
            const installed = banks.some((bank) => bank.id === entry.id)
            return (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{entry.name}</p>
                  <p className="text-xs text-fg-subtle tabular-nums">
                    {entry.questionCount} 题 · v{entry.version}
                  </p>
                </div>
                {installed ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-fg-subtle">
                    <Check className="size-3.5 text-success" />
                    已安装
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={installing === entry.id}
                    onClick={() => void install(entry)}
                  >
                    安装
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Box>
    </section>
  )
}
