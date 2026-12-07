import {
  Cloud,
  Database,
  Info,
  type LucideIcon,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import { type SettingsTab, useUIState } from '@/store/useUIStore'
import { Button, cn, FluidHover } from '@/ui'
import { AboutSettings } from './AboutSettings'
import { AISettings } from './AISettings'
import { DataSettings } from './DataSettings'
import { StudySettings } from './StudySettings'
import { SyncSettings } from './SyncSettings'

const TABS: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: 'study', label: '偏好', icon: SlidersHorizontal },
  { id: 'ai', label: 'AI 助手', icon: Sparkles },
  { id: 'data', label: '数据管理', icon: Database },
  { id: 'sync', label: '云同步', icon: Cloud },
  { id: 'about', label: '关于', icon: Info },
]

export function SettingsDialog() {
  const open = useUIState((s) => s.settingsOpen)
  const tab = useUIState((s) => s.settingsTab)
  const setTab = useUIState((s) => s.setSettingsTab)
  const closeSettings = useUIState((s) => s.closeSettings)
  const current = TABS.find((t) => t.id === tab) ?? TABS[0]

  return (
    <D.Root open={open} onOpenChange={(next) => !next && closeSettings()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <D.Content
          aria-describedby={undefined}
          className={cn(
            'fixed z-50 flex flex-col overflow-hidden bg-page shadow-popover outline-none sm:grid sm:grid-cols-[196px_minmax(0,1fr)]',
            'inset-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(680px,88dvh)] sm:w-[min(880px,calc(100vw-48px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
            'data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in',
          )}
        >
          {/* Navigation: sidebar on desktop, a row of tabs on mobile */}
          <nav aria-label="设置分类" className="flex shrink-0 flex-col sm:pb-3">
            <div className="flex h-13 items-center justify-between px-4 sm:h-auto sm:px-5 sm:pt-5 sm:pb-3">
              <D.Title className="flex items-baseline gap-2 text-lg font-semibold text-fg">
                设置
                <span className="text-xs font-normal text-fg-subtle tabular-nums sm:hidden">
                  v{__APP_VERSION__}
                </span>
              </D.Title>
              <D.Close asChild>
                <Button variant="ghost" size="icon-sm" aria-label="关闭设置" className="sm:hidden">
                  <X />
                </Button>
              </D.Close>
            </div>
            <div className="overflow-x-auto px-2 pb-2 sm:overflow-visible sm:px-3 sm:pb-0">
              <FluidHover activeValue={tab} className="w-max gap-0.5 max-sm:flex-row sm:w-auto">
                {TABS.map((item) => {
                  const active = item.id === tab
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-fluid-item
                      data-value={item.id}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setTab(item.id)}
                      className={cn(
                        'relative flex h-8 shrink-0 items-center gap-2 rounded-lg px-2.5 text-base whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active ? 'font-medium text-fg' : 'text-fg-muted hover:text-fg',
                      )}
                    >
                      <item.icon className="size-4 shrink-0 text-fg-subtle max-sm:hidden" />
                      {item.label}
                    </button>
                  )
                })}
              </FluidHover>
            </div>
            <button
              type="button"
              onClick={() => setTab('about')}
              className="mt-auto hidden px-5 pt-3 text-left text-xs text-fg-subtle tabular-nums hover:text-fg-muted sm:block"
            >
              iFace v{__APP_VERSION__}
            </button>
          </nav>

          <div className="flex min-h-0 flex-1 flex-col">
            <header className="hidden shrink-0 items-center justify-between gap-4 px-6 pt-5 pb-3 sm:flex">
              <h2 className="text-lg font-semibold text-fg">{current.label}</h2>
              <D.Close asChild>
                <Button variant="ghost" size="icon-sm" aria-label="关闭设置" className="-mr-2">
                  <X />
                </Button>
              </D.Close>
            </header>
            {tab === 'study' ? <StudySettings /> : null}
            {tab === 'ai' ? <AISettings /> : null}
            {tab === 'data' ? <DataSettings /> : null}
            {tab === 'sync' ? <SyncSettings /> : null}
            {tab === 'about' ? <AboutSettings /> : null}
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
