import { ArrowUpRight, Compass } from 'lucide-react'
import { useUIState } from '@/store/useUIStore'
import { Button, Kbd, ListItem } from '@/ui'
import { ABOUT_LINKS, SHORTCUT_GROUPS } from './about'
import { SettingsBody, SettingsGroup, StaticRow } from './parts'

export function AboutSettings() {
  const setOnboardingOpen = useUIState((s) => s.setOnboardingOpen)

  return (
    <SettingsBody>
      <SettingsGroup>
        <StaticRow
          trailing={<span className="text-sm text-fg-subtle tabular-nums">v{__APP_VERSION__}</span>}
        >
          <span className="font-medium text-fg">iFace</span>
        </StaticRow>
        {ABOUT_LINKS.map((link) => (
          <ListItem
            key={link.href}
            asChild
            title={link.label}
            chevron={false}
            value={<ArrowUpRight className="size-4 text-fg-subtle" />}
          >
            {/* biome-ignore lint/a11y/useAnchorContent: ListItem fills in the row's content */}
            <a href={link.href} target="_blank" rel="noreferrer" />
          </ListItem>
        ))}
      </SettingsGroup>

      <SettingsGroup>
        <ListItem
          title="新手引导"
          accessory={
            <Button variant="secondary" size="sm" onClick={() => setOnboardingOpen(true)}>
              <Compass />
              重新查看
            </Button>
          }
        />
      </SettingsGroup>

      <SettingsGroup
        title="快捷键"
        plain
        footer="输入框聚焦时，单键快捷键不会触发。"
        className="max-sm:hidden"
      >
        <div className="gap-4 sm:columns-2">
          {SHORTCUT_GROUPS.map((group) => (
            <SettingsGroup
              key={group.title}
              title={group.title}
              className="mb-4 break-inside-avoid"
            >
              {group.items.map((item) => (
                <StaticRow
                  key={`${group.title}-${item.label}`}
                  trailing={item.keys.map((key) => <Kbd key={key}>{key}</Kbd>)}
                >
                  <span className="text-sm text-fg-muted">{item.label}</span>
                </StaticRow>
              ))}
            </SettingsGroup>
          ))}
        </div>
      </SettingsGroup>

      <SettingsGroup title="数据与隐私" listClassName="px-4 py-3">
        <p className="text-sm leading-relaxed text-fg-muted">
          学习进度、笔记和 AI 配置都只保存在这台设备的浏览器里，不经过任何 iFace
          服务器。需要换设备时，可以在「数据管理」导出备份，或在「云同步」用自己的 GitHub 私人 Gist
          同步。AI 请求由浏览器直接发往你配置的服务商。
        </p>
      </SettingsGroup>

      <p className="px-4 text-xs text-fg-subtle">MIT License · © 2026 Dogxi</p>
    </SettingsBody>
  )
}
