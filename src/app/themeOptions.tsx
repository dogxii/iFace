import { type LucideIcon, Monitor, Moon, Sun } from 'lucide-react'
import { type ThemePreference, useStudyState } from '@/store/useStudyStore'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  SegmentedControl,
  Tooltip,
} from '@/ui'

export const THEME_OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
  { value: 'system', label: '跟随系统', icon: Monitor },
]

const SEGMENTS = THEME_OPTIONS.map(({ value, label, icon: Icon }) => ({
  value,
  label,
  icon: <Icon />,
}))

/** Light / dark / system picker for settings and onboarding (the shell uses a menu instead). */
export function ThemeSegmentedControl({ className }: { className?: string }) {
  const theme = useStudyState((s) => s.theme)
  const setTheme = useStudyState((s) => s.setTheme)
  return (
    <SegmentedControl
      label="主题"
      value={theme}
      onValueChange={setTheme}
      options={SEGMENTS}
      className={className}
    />
  )
}

export function ThemeButton({ side = 'top' }: { side?: 'top' | 'right' | 'bottom' }) {
  const theme = useStudyState((s) => s.theme)
  const setTheme = useStudyState((s) => s.setTheme)
  const current = THEME_OPTIONS.find((option) => option.value === theme) ?? THEME_OPTIONS[2]
  return (
    <DropdownMenu>
      <Tooltip content={`主题：${current.label}`} side={side}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`主题：${current.label}`}>
            <current.icon />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent side={side} align="end" className="min-w-36">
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
