import { ChevronDown, Menu, Search, Settings } from 'lucide-react'
import { lazy, type ReactNode, Suspense, useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { CommandPalette } from '@/features/command-palette/CommandPalette'
import { PALETTE_SHORTCUT } from '@/features/command-palette/shortcut'
import { useGistAutoSync } from '@/features/settings/useGistSync'
import { useScrolled } from '@/hooks/useScrolled'
import { preloadPath } from '@/lib/routePreload'
import { useAuthState } from '@/store/useAuthStore'
import { type ThemePreference, useStudyState } from '@/store/useStudyStore'
import { useUIState } from '@/store/useUIStore'
import {
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  FluidHover,
  Kbd,
  Progress,
  Sheet,
  SheetContent,
  Tooltip,
} from '@/ui'
import { isNavItemActive, PRIMARY_NAV, TOOL_NAV } from './navigation'
import { THEME_OPTIONS } from './themeOptions'

function Brand() {
  return (
    <NavLink
      to="/"
      onPointerEnter={() => preloadPath('/')}
      className="mr-2 flex h-9 shrink-0 items-center rounded-md text-md font-semibold tracking-tight text-fg outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      iFace
    </NavLink>
  )
}

/** Gray text links; the gliding highlight (desktop) or a gray fill (phone) marks the page. */
const navLinkClass = (active: boolean) =>
  cn(
    'relative z-10 flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-base whitespace-nowrap transition-colors duration-150',
    active ? 'text-fg' : 'text-fg-muted hover:text-fg',
  )

function ReviewCount() {
  const reviewCount = useStudyState((s) => s.statusCounts.review)
  if (reviewCount <= 0) return null
  return (
    <span className="text-xs tabular-nums text-fg-subtle">
      <span className="sr-only">待复习 </span>
      {reviewCount}
    </span>
  )
}

/** Desktop navigation: primary pages as text links, tools behind one menu. */
function DesktopNav() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const toolActive = TOOL_NAV.some((item) => isNavItemActive(item, pathname))
  const activeValue = toolActive
    ? 'tools'
    : PRIMARY_NAV.find((item) => isNavItemActive(item, pathname))?.path
  return (
    <nav aria-label="主导航" className="hidden min-w-0 flex-1 md:flex">
      <FluidHover orientation="horizontal" activeValue={activeValue} className="gap-0.5">
        {PRIMARY_NAV.map((item) => {
          const active = isNavItemActive(item, pathname)
          return (
            <NavLink
              key={item.path}
              to={item.path}
              data-fluid-item=""
              data-value={item.path}
              aria-current={active ? 'page' : undefined}
              className={navLinkClass(active)}
              onPointerEnter={() => preloadPath(item.path)}
              onFocus={() => preloadPath(item.path)}
            >
              {item.label}
              {item.showReviewCount ? <ReviewCount /> : null}
            </NavLink>
          )
        })}
        <DropdownMenu>
          <DropdownMenuTrigger
            data-fluid-item=""
            data-value="tools"
            className={cn(navLinkClass(toolActive), 'group data-[state=open]:text-fg')}
          >
            工具
            <ChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-44">
            {TOOL_NAV.map((item) => (
              <DropdownMenuItem
                key={item.path}
                onSelect={() => navigate(item.path)}
                onPointerEnter={() => preloadPath(item.path)}
                className={cn(isNavItemActive(item, pathname) && 'bg-muted')}
              >
                <item.icon />
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </FluidHover>
    </nav>
  )
}

/** Phone navigation inside the slide-out sheet. */
function MobileNav({ onNavigate }: { onNavigate: () => void }) {
  const { pathname } = useLocation()
  const groups = [
    { label: null, items: PRIMARY_NAV },
    { label: '工具', items: TOOL_NAV },
  ]
  return (
    <nav aria-label="主导航" className="flex flex-col gap-px">
      {groups.map((group) => (
        <div key={group.label ?? 'main'} className="flex flex-col gap-px">
          {group.label ? (
            <div className="px-3 pt-4 pb-1.5 text-xs text-fg-subtle">{group.label}</div>
          ) : null}
          {group.items.map((item) => {
            const active = isNavItemActive(item, pathname)
            return (
              <NavLink
                key={item.path}
                to={item.path}
                aria-current={active ? 'page' : undefined}
                onClick={onNavigate}
                className={cn(
                  navLinkClass(active),
                  'h-11 active:bg-muted [&_svg]:size-[18px]',
                  active && 'bg-muted',
                )}
              >
                <item.icon className={active ? 'text-fg' : 'text-fg-subtle'} />
                <span className="flex-1">{item.label}</span>
                {item.showReviewCount ? <ReviewCount /> : null}
              </NavLink>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

function TodayGoal() {
  const todayCount = useStudyState((s) => s.streak.todayCount)
  const dailyGoal = useStudyState((s) => s.dailyGoal)
  const done = Math.min(todayCount, dailyGoal)
  return (
    <div className="px-3">
      <div className="flex justify-between text-xs text-fg-muted">
        <span>今日目标</span>
        <span className="font-medium tabular-nums text-fg">
          {done} / {dailyGoal}
        </span>
      </div>
      <Progress
        value={todayCount}
        max={dailyGoal}
        size="xs"
        className="mt-2"
        label="今日目标进度"
      />
    </div>
  )
}

function ThemeButton() {
  const theme = useStudyState((s) => s.theme)
  const setTheme = useStudyState((s) => s.setTheme)
  const current = THEME_OPTIONS.find((option) => option.value === theme) ?? THEME_OPTIONS[2]
  return (
    <DropdownMenu>
      <Tooltip content={`主题：${current.label}`} side="bottom">
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`主题：${current.label}`}>
            <current.icon />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => setTheme(value as ThemePreference)}
        >
          {THEME_OPTIONS.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <option.icon />
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Settings button; shows the GitHub avatar once signed in, so sync state is one glance away. */
function SettingsButton() {
  const user = useAuthState((s) => s.user)
  const openSettings = useUIState((s) => s.openSettings)
  const label = user ? `设置（${user.name ?? user.login}）` : '设置'
  return (
    <Tooltip content={label} side="bottom">
      <Button variant="ghost" size="icon-sm" aria-label={label} onClick={() => openSettings()}>
        {user ? <img src={user.avatar_url} alt="" className="size-5 rounded-full" /> : <Settings />}
      </Button>
    </Tooltip>
  )
}

function SearchButton() {
  const setPaletteOpen = useUIState((s) => s.setPaletteOpen)
  return (
    <>
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="mr-1.5 hidden h-8 w-44 items-center gap-2 rounded-lg bg-muted px-2.5 text-sm text-fg-subtle transition-[background-color,scale] duration-150 hover:bg-muted-hover active:scale-[0.99] lg:flex"
      >
        <Search className="size-4" />
        搜索题目…
        <Kbd className="ml-auto bg-elevated">{PALETTE_SHORTCUT}</Kbd>
      </button>
      <Tooltip content="搜索" shortcut={PALETTE_SHORTCUT} side="bottom">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="搜索"
          className="lg:hidden"
          onClick={() => setPaletteOpen(true)}
        >
          <Search />
        </Button>
      </Tooltip>
    </>
  )
}

/** Sticky top bar, as in iFace 1.4: brand, page links, then search / theme / settings. */
function TopNav() {
  const setMobileNavOpen = useUIState((s) => s.setMobileNavOpen)
  const scrolled = useScrolled()
  return (
    <header
      className={cn(
        'sticky top-0 z-40 h-13 transition-[background-color,box-shadow] duration-200',
        scrolled
          ? 'bg-page/85 shadow-[0_0.5px_0_var(--ds-border)] backdrop-blur-md backdrop-saturate-150'
          : 'bg-page',
      )}
    >
      <div className="mx-auto flex h-full max-w-[1160px] items-center gap-1 px-4 sm:px-8 lg:px-12">
        <Brand />
        <DesktopNav />
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <SearchButton />
          <ThemeButton />
          <SettingsButton />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="菜单"
            className="md:hidden"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu />
          </Button>
        </div>
      </div>
    </header>
  )
}

/** ⌘K / Ctrl+K toggles the command palette from anywhere, including text fields. */
function usePaletteHotkey() {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      if (event.altKey || event.shiftKey) return
      event.preventDefault()
      const { paletteOpen, setPaletteOpen } = useUIState.getState()
      setPaletteOpen(!paletteOpen)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
}

const loadSettingsDialog = () => import('@/features/settings/SettingsDialog')
const SettingsDialog = lazy(() => loadSettingsDialog().then((m) => ({ default: m.SettingsDialog })))

/** Settings live in their own chunk: mounted on first open and preloaded once the app is idle. */
function LazySettingsDialog() {
  const open = useUIState((s) => s.settingsOpen)
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  useEffect(() => {
    const timer = window.setTimeout(loadSettingsDialog, 3000)
    return () => window.clearTimeout(timer)
  }, [])

  if (!mounted) return null
  return (
    <Suspense fallback={null}>
      <SettingsDialog />
    </Suspense>
  )
}

/**
 * Application frame: a sticky top bar over the page, with the page links in a slide-out sheet on
 * phones. Pages render inside `children`; their own headers sit below the bar and scroll away.
 */
export function AppShell({ children }: { children: ReactNode }) {
  useGistAutoSync()
  usePaletteHotkey()
  const mobileNavOpen = useUIState((s) => s.mobileNavOpen)
  const setMobileNavOpen = useUIState((s) => s.setMobileNavOpen)

  return (
    <div className="min-h-dvh bg-canvas text-fg">
      <TopNav />
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent title="iFace" width={280} className="md:hidden">
          <div className="flex h-full flex-col p-2.5">
            <MobileNav onNavigate={() => setMobileNavOpen(false)} />
            <div className="mt-auto border-t border-line pt-3 pb-1">
              <TodayGoal />
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {children}

      <LazySettingsDialog />
      <CommandPalette />
    </div>
  )
}
