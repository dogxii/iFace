import {
  CircleAlert,
  CircleCheck,
  CloudDownload,
  CloudUpload,
  Lock,
  LogOut,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { deleteBackupGist, pullFromGist, pushToGist } from '@/lib/gistSync'
import { useAIStore } from '@/store/useAIStore'
import { useAuthStore } from '@/store/useAuthStore'
import { Button, Callout, List, ListItem, Spinner } from '@/ui'
import { GitHubMark, SettingsBody, SettingsGroup, StaticRow } from './parts'
import { formatSyncSummary } from './settingsData'
import { useSyncState } from './useGistSync'

const FEATURES = [
  { icon: Lock, text: '备份到私人 Gist，仅自己可见' },
  { icon: MonitorSmartphone, text: '多设备同步学习进度、笔记和自定义题库' },
  { icon: ShieldCheck, text: '只申请 gist 权限，不读写代码仓库' },
  { icon: RefreshCw, text: '登录后自动拉取上次的备份' },
]

export function SyncSettings() {
  const { token, user, isLoggedIn, loading, login, logout } = useAuthStore()
  const { sessions, upsertSessions } = useAIStore()
  const lastResult = useSyncState((s) => s.lastResult)
  const setLastResult = useSyncState((s) => s.setLastResult)
  const [busy, setBusy] = useState<'push' | 'pull' | 'delete' | null>(null)

  const handlePush = async () => {
    if (!token) return
    setBusy('push')
    setLastResult(null)
    try {
      const result = await pushToGist(token, Object.values(sessions))
      if (result.ok) {
        if (result.aiSessions?.length) upsertSessions(result.aiSessions)
        setLastResult({
          ok: true,
          message: formatSyncSummary('已备份', result),
          at: result.exportedAt,
        })
      } else {
        setLastResult({ ok: false, message: `备份失败：${result.error ?? '未知错误'}` })
      }
    } catch (err) {
      setLastResult({
        ok: false,
        message: `备份失败：${err instanceof Error ? err.message : String(err)}`,
      })
    } finally {
      setBusy(null)
    }
  }

  const handlePull = async () => {
    if (!token) return
    if (!window.confirm('确定要从云端恢复数据吗？这将覆盖本地学习记录。')) return
    setBusy('pull')
    setLastResult(null)
    try {
      const result = await pullFromGist(token, Object.values(sessions))
      if (result === null) {
        setLastResult({ ok: false, message: '云端暂无备份，请先执行「备份到云端」' })
      } else if (result.ok) {
        if (result.aiSessions?.length) upsertSessions(result.aiSessions)
        setLastResult({
          ok: true,
          message: formatSyncSummary('已同步', result),
          at: result.exportedAt,
        })
      } else {
        setLastResult({ ok: false, message: `恢复失败：${result.error ?? '未知错误'}` })
      }
    } catch (err) {
      setLastResult({
        ok: false,
        message: `恢复失败：${err instanceof Error ? err.message : String(err)}`,
      })
    } finally {
      setBusy(null)
    }
  }

  const handleDelete = async () => {
    if (!token) return
    if (!window.confirm('确定要删除云端备份 Gist 吗？此操作不可撤销，本地数据不受影响。')) return
    setBusy('delete')
    const result = await deleteBackupGist(token)
    setBusy(null)
    setLastResult({
      ok: result.ok,
      message: result.ok ? '云端备份已删除' : `删除失败：${result.error}`,
    })
  }

  if (!isLoggedIn || !user) {
    return (
      <SettingsBody>
        <div className="flex flex-col items-center px-2 pt-6 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-fg text-canvas">
            <GitHubMark className="size-6" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-fg">用 GitHub 账号同步进度</h3>
          <p className="mt-1 max-w-sm text-base text-fg-muted">
            学习进度和自定义题库会备份到你的私人 Gist，换设备、清缓存都不怕丢。
          </p>
          <Button className="mt-5" variant="primary" onClick={login} loading={loading}>
            <GitHubMark />
            {loading ? '跳转中…' : '用 GitHub 登录'}
          </Button>
        </div>
        <SettingsGroup className="mx-auto w-full max-w-md">
          {FEATURES.map((item) => (
            <StaticRow
              key={item.text}
              leading={<item.icon className="size-4 shrink-0 text-fg-subtle" />}
            >
              <span className="text-sm text-fg-muted">{item.text}</span>
            </StaticRow>
          ))}
        </SettingsGroup>
      </SettingsBody>
    )
  }

  return (
    <SettingsBody>
      <SettingsGroup title="账号">
        <StaticRow
          leading={<img src={user.avatar_url} alt="" className="size-9 rounded-full bg-muted" />}
          trailing={
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut />
              退出
            </Button>
          }
        >
          <p className="truncate text-base font-medium text-fg">{user.name || user.login}</p>
          <p className="truncate text-xs text-fg-subtle">@{user.login}</p>
        </StaticRow>
      </SettingsGroup>

      <SettingsGroup
        title="同步"
        plain
        footer="备份会和云端较新的数据合并，不会丢失另一台设备的进度。"
      >
        {lastResult ? (
          <Callout
            tone={lastResult.ok ? 'success' : 'danger'}
            icon={lastResult.ok ? <CircleCheck /> : <CircleAlert />}
            className="mb-1.5 pr-2 text-xs"
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p>{lastResult.message}</p>
                {lastResult.at ? (
                  <p className="mt-0.5 text-fg-subtle">
                    备份时间：{new Date(lastResult.at).toLocaleString('zh-CN')}
                  </p>
                ) : null}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                className="-my-1 size-6"
                aria-label="关闭提示"
                onClick={() => setLastResult(null)}
              >
                <X />
              </Button>
            </div>
          </Callout>
        ) : null}
        <List>
          <ListItem
            icon={<SyncIcon busy={busy === 'push'} icon={<CloudUpload />} />}
            title={busy === 'push' ? '备份中…' : '备份到云端'}
            description="把本地进度和题库上传到 GitHub Gist"
            chevron={false}
            disabled={busy !== null}
            onClick={handlePush}
            className="disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
          />
          <ListItem
            icon={<SyncIcon busy={busy === 'pull'} icon={<CloudDownload />} />}
            title={busy === 'pull' ? '恢复中…' : '从云端恢复'}
            description="拉取最新备份并合并到本地"
            chevron={false}
            disabled={busy !== null}
            onClick={handlePull}
            className="disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
          />
        </List>
      </SettingsGroup>

      <SettingsGroup title="危险操作">
        <ListItem
          title="删除云端备份"
          description="删除 GitHub 上的备份 Gist，本地数据不受影响"
          accessory={
            <Button
              variant="danger-ghost"
              size="sm"
              onClick={handleDelete}
              loading={busy === 'delete'}
              disabled={busy !== null && busy !== 'delete'}
            >
              <Trash2 />
              删除 Gist
            </Button>
          }
        />
      </SettingsGroup>
    </SettingsBody>
  )
}

/** The leading icon of a sync row; a spinner while that action runs. */
function SyncIcon({ busy, icon }: { busy: boolean; icon: ReactNode }) {
  return (
    <span className="grid size-5 shrink-0 place-items-center text-fg-muted [&_svg]:size-[18px]">
      {busy ? <Spinner size="sm" /> : icon}
    </span>
  )
}
