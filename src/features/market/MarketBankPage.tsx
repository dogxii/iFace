import {
  ArrowUpCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  PackageX,
  ShieldAlert,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BankPreview } from '@/features/banks/BankPreview'
import { bankHomepage } from '@/features/banks/bankPage'
import { useDelayedFlag } from '@/hooks/useDelayedFlag'
import { type InstallPlan, installRemoteBank, prepareInstall } from '@/lib/banks/install'
import { blockedReason, loadCuration, marketPath } from '@/lib/banks/market'
import { type BankSource, describeSource, parseBankSource } from '@/lib/banks/source'
import { initLibraryStore } from '@/store/useLibraryStore'
import { Box, Button, Callout, EmptyState, Page, PageTitle, Skeleton, toast } from '@/ui'
import { installAction } from './marketPage'

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** `/market/gh/:owner/:repo` or `/market/url?src=<manifest url>` → a bank source. */
function useRouteSource(): { source: BankSource | null; error: string | null } {
  const { owner, repo } = useParams()
  const [params] = useSearchParams()
  const src = params.get('src')
  return useMemo(() => {
    if (owner && repo) {
      const parsed = parseBankSource(`${owner}/${repo}`)
      return parsed.ok
        ? { source: parsed.source, error: null }
        : { source: null, error: parsed.error }
    }
    const parsed = parseBankSource(src ?? '')
    if (!parsed.ok) return { source: null, error: parsed.error }
    return { source: parsed.source, error: null }
  }, [owner, repo, src])
}

function shareUrl(source: BankSource): string {
  if (source.kind === 'github' && !source.path) {
    return `${window.location.origin}${marketPath(source.owner, source.repo)}`
  }
  const src =
    source.kind === 'url'
      ? source.url
      : `https://github.com/${source.owner}/${source.repo}/tree/HEAD/${source.path}`
  return `${window.location.origin}/market/url?src=${encodeURIComponent(src)}`
}

export default function MarketBankPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { source, error: sourceError } = useRouteSource()
  const [plan, setPlan] = useState<InstallPlan | null>(null)
  const [blocked, setBlocked] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(sourceError)
  const [attempt, setAttempt] = useState(0)
  const [installing, setInstalling] = useState(false)
  const showSkeleton = useDelayedFlag(!plan && !error)

  useEffect(() => {
    void initLibraryStore()
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt re-runs a failed load
  useEffect(() => {
    setPlan(null)
    setBlocked(null)
    setError(sourceError)
    if (!source) return
    let cancelled = false
    const name = source.kind === 'github' ? `${source.owner}/${source.repo}` : null
    Promise.all([prepareInstall(source), loadCuration()])
      .then(([next, curation]) => {
        if (cancelled) return
        setPlan(next)
        setBlocked(name ? blockedReason(curation, name) : null)
      })
      .catch((reason) => !cancelled && setError(errorMessage(reason)))
    return () => {
      cancelled = true
    }
  }, [source, sourceError, attempt])

  const back = {
    label: '题库市场',
    // Return to the search the user came from when there is one.
    onClick: () => (location.key !== 'default' ? navigate(-1) : navigate('/market')),
  }
  const title = plan?.remote.validation.bank?.name ?? (source ? describeSource(source) : '题库')

  if (error) {
    return (
      <Page>
        <PageTitle title={title} back={back} />
        <EmptyState
          className="mt-6"
          icon={<PackageX />}
          title="读取题库失败"
          description={error}
          action={
            source ? (
              <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
                重试
              </Button>
            ) : null
          }
        />
      </Page>
    )
  }

  if (!plan || !source) {
    return (
      <Page>
        <PageTitle title={title} back={back} />
        {showSkeleton ? (
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Skeleton className="h-80 rounded-card" />
            <Skeleton className="h-56 rounded-card" />
          </div>
        ) : null}
      </Page>
    )
  }

  const bank = plan.remote.validation.bank
  const action = installAction(plan)
  const homepage = bankHomepage({ origin: plan.remote.origin, homepage: bank?.homepage })

  const install = async () => {
    setInstalling(true)
    try {
      const installed = await installRemoteBank(plan.remote)
      toast.success(plan.previous ? `已更新「${installed.name}」` : `已安装「${installed.name}」`, {
        description: `${installed.questionCount} 道题，可以在题库和练习里看到了。`,
      })
      setPlan({ ...plan, previous: installed, diff: undefined, removedWithData: 0 })
    } catch (reason) {
      toast.error('安装失败', { description: errorMessage(reason) })
    } finally {
      setInstalling(false)
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(source))
      toast.success('已复制分享链接')
    } catch {
      toast.error('复制失败，请手动复制地址栏里的链接')
    }
  }

  const meta: [string, string][] = bank
    ? [
        [
          '版本',
          plan.previous && plan.previous.version !== bank.version
            ? `v${plan.previous.version} → v${bank.version}`
            : `v${bank.version}`,
        ],
        ['题目', `${bank.questionCount} 道`],
        ['作者', bank.authors.join('、') || '未填写'],
        ['许可', bank.license],
        ['语言', bank.language],
        ...(plan.remote.origin.kind === 'github'
          ? ([['提交', plan.remote.origin.sha.slice(0, 7)]] as [string, string][])
          : []),
      ]
    : []

  return (
    <Page>
      <PageTitle
        title={title}
        description={bank?.description ?? describeSource(source)}
        back={back}
      />

      {blocked ? (
        <Callout
          tone="danger"
          icon={<ShieldAlert />}
          title="这个题库已被 iFace 屏蔽"
          className="mt-6"
        >
          {blocked}。仍然可以在「题库管理」里用仓库地址安装，请自行判断内容。
        </Callout>
      ) : null}

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Box padding="md" className="min-w-0 sm:p-6">
          <BankPreview plan={plan} detailed />
        </Box>

        <aside className="flex min-w-0 flex-col gap-5 max-lg:-order-1 lg:sticky lg:top-17">
          <Box padding="md" className="flex flex-col gap-4">
            {action === 'current' ? (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-1.5 text-sm font-medium text-success">
                  <Check className="size-4" />
                  已安装最新版本
                </p>
                <Button asChild variant="secondary">
                  <Link to="/questions">去题库看看</Link>
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                size="lg"
                loading={installing}
                disabled={action === 'invalid' || blocked !== null}
                onClick={install}
              >
                {installing ? null : action === 'update' ? <ArrowUpCircle /> : <Download />}
                {action === 'update' ? '更新' : action === 'invalid' ? '无法安装' : '安装'}
              </Button>
            )}

            {meta.length > 0 ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {meta.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-fg-subtle">{label}</dt>
                    <dd className="min-w-0 truncate text-right text-fg tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <div className="flex gap-2 border-t border-line pt-4">
              {homepage ? (
                <Button asChild variant="secondary" size="sm" className="flex-1">
                  <a href={homepage} target="_blank" rel="noreferrer">
                    <ExternalLink />
                    {plan.remote.origin.kind === 'github' ? 'GitHub' : '打开链接'}
                  </a>
                </Button>
              ) : null}
              <Button variant="secondary" size="sm" className="flex-1" onClick={copyLink}>
                <Copy />
                分享链接
              </Button>
            </div>
          </Box>
          <p className="px-1 text-xs leading-relaxed text-fg-subtle">
            社区题库由作者维护，iFace 不做审核。题目和学习数据只保存在你的浏览器里。
          </p>
        </aside>
      </div>
    </Page>
  )
}
