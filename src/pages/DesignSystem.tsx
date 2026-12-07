import {
  ArrowRight,
  BookOpen,
  Check,
  Ellipsis,
  Eye,
  FileText,
  Inbox,
  Lightbulb,
  Mic,
  Moon,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { ModuleMark } from '@/components/ModuleMark'
import { initLibraryStore, useLibraryState } from '@/store/useLibraryStore'
import {
  Box,
  BoxHeader,
  Breadcrumb,
  Button,
  Callout,
  Composer,
  cn,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  Field,
  FluidHover,
  Input,
  Kbd,
  ListIcon,
  ListItem,
  ListSection,
  PageHeader,
  PageTitle,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Progress,
  ProgressRing,
  SectionHeader,
  SegmentedControl,
  Select,
  Sheet,
  SheetContent,
  SheetTrigger,
  Skeleton,
  Spinner,
  Stat,
  StatGroup,
  StatusDot,
  StepProgress,
  Switch,
  SwitchRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Tag,
  Textarea,
  Tooltip,
  toast,
} from '@/ui'

const COLOR_TOKENS = [
  ['page', 'bg-page'],
  ['canvas', 'bg-canvas'],
  ['subtle', 'bg-subtle'],
  ['muted', 'bg-muted'],
  ['muted-hover', 'bg-muted-hover'],
  ['elevated', 'bg-elevated'],
  ['line', 'bg-line'],
  ['fg-subtle', 'bg-fg-subtle'],
  ['fg-muted', 'bg-fg-muted'],
  ['fg', 'bg-fg'],
  ['accent', 'bg-accent'],
  ['accent-subtle', 'bg-accent-subtle'],
  ['success', 'bg-success'],
  ['warning', 'bg-warning'],
  ['danger', 'bg-danger'],
] as const

const TYPE_SCALE = [
  ['2xl · 24', 'text-2xl font-semibold', '早上好，今天有 5 道题到期'],
  ['md · 15 · 标题', 'text-md font-semibold', 'React 中 useEffect 的执行时机'],
  ['md · 15 · 正文', 'text-md', '答案正文：Agent 不仅会回答，还会行动、调用工具、管理状态。'],
  ['base · 14', 'text-base', '默认正文与表单文字'],
  ['sm · 13', 'text-sm text-fg-muted', '列表、按钮、导航'],
  ['xs · 12', 'text-xs text-fg-subtle', '辅助信息 · 3 天前 · #标签'],
] as const

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 pt-14 first:pt-8">
      <h2 className="mb-5 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      {label ? <span className="w-24 shrink-0 text-xs text-fg-subtle">{label}</span> : null}
      {children}
    </div>
  )
}

const NAV = [
  ['tokens', '设计 Token'],
  ['buttons', '按钮'],
  ['tags', '标签与状态'],
  ['forms', '表单'],
  ['controls', '选择控件'],
  ['lists', '列表与悬停'],
  ['progress', '进度'],
  ['surfaces', '容器与数据'],
  ['feedback', '反馈'],
  ['overlays', '浮层'],
  ['shell', '应用外壳'],
  ['patterns', '组合示例'],
] as const

export default function DesignSystem() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [segment, setSegment] = useState<'answer' | 'mine' | 'check'>('answer')
  const [status, setStatus] = useState('unmastered')
  const [mastery, setMastery] = useState<'danger' | 'warning' | 'success'>('success')
  const [toggles, setToggles] = useState({ voice: true, fab: false })
  const [showHidden, setShowHidden] = useState(true)
  const [section, setSection] = useState<string>(NAV[0][0])
  const [choice, setChoice] = useState('technical')
  const [chips, setChips] = useState<string[]>(['React'])
  const [hovered, setHovered] = useState('questions')
  const modules = useLibraryState((s) => s.modules)
  const moduleKeys = useLibraryState((s) => s.moduleOrder)
  useEffect(() => {
    void initLibraryStore()
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <div className="min-h-dvh bg-page font-sans text-fg antialiased">
      <PageHeader
        className="sticky top-0"
        title={<Breadcrumb items={[{ label: 'iFace' }, { label: '设计系统' }]} />}
        actions={
          <>
            <span className="text-xs text-fg-subtle">PawKit · dev only</span>
            <Tooltip content={dark ? '切换到亮色' : '切换到暗色'}>
              <Button
                variant="ghost"
                size="icon"
                aria-label="切换主题"
                onClick={() => setDark((value) => !value)}
              >
                {dark ? <Sun /> : <Moon />}
              </Button>
            </Tooltip>
          </>
        }
      />
      <div className="mx-auto flex max-w-6xl gap-12 px-8">
        <nav
          aria-label="设计系统目录"
          className="sticky top-13 hidden h-[calc(100dvh-52px)] w-40 shrink-0 py-8 lg:block"
        >
          <FluidHover activeValue={section} className="gap-px">
            {NAV.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                data-fluid-item=""
                data-value={id}
                onClick={() => setSection(id)}
                className={cn(
                  'relative z-10 flex h-8 items-center rounded-lg px-3 text-sm transition-colors',
                  section === id ? 'text-fg' : 'text-fg-muted hover:text-fg',
                )}
              >
                {label}
              </a>
            ))}
          </FluidHover>
        </nav>

        <main className="min-w-0 flex-1 pt-8 pb-20">
          <PageTitle title="设计系统" />

          <Section id="tokens" title="设计 Token">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {COLOR_TOKENS.map(([name, bg]) => (
                <div key={name}>
                  <div className={`h-14 rounded-lg shadow-card ${bg}`} />
                  <div className="mt-1.5 text-xs text-fg-muted">{name}</div>
                </div>
              ))}
            </div>
            <div className="mt-8 space-y-3">
              {TYPE_SCALE.map(([label, cls, sample]) => (
                <div key={label} className="flex items-baseline gap-6">
                  <span className="w-24 shrink-0 text-xs text-fg-subtle tabular-nums">{label}</span>
                  <span className={cls}>{sample}</span>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              {['rounded-md · 9', 'rounded-lg · 12', 'rounded-xl · 18', 'rounded-2xl · 24'].map(
                (r) => (
                  <div
                    key={r}
                    className={`flex h-16 w-28 items-end bg-muted p-2 text-xs text-fg-muted ${r.split(' ')[0]}`}
                  >
                    {r}
                  </div>
                ),
              )}
              {['shadow-card', 'shadow-card-hover', 'shadow-popover'].map((shadow) => (
                <div
                  key={shadow}
                  className={`flex h-16 w-28 items-end rounded-card bg-canvas p-2 text-xs text-fg-muted ${shadow}`}
                >
                  {shadow}
                </div>
              ))}
            </div>
          </Section>

          <Section id="buttons" title="按钮">
            <Row label="变体">
              <Button variant="primary">开始练习</Button>
              <Button variant="secondary">随机一题</Button>
              <Button variant="solid">继续上次</Button>
              <Button variant="surface">筛选</Button>
              <Button variant="ghost">取消</Button>
              <Button variant="danger">删除</Button>
              <Button variant="danger-ghost">
                <Trash2 />
                清空记录
              </Button>
              <Button variant="link">查看全部</Button>
            </Row>
            <Row label="尺寸">
              <Button size="sm">小号</Button>
              <Button size="md">默认</Button>
              <Button size="lg" variant="primary">
                <Play />
                大号
              </Button>
            </Row>
            <Row label="图标 / 快捷键">
              <Button variant="primary" shortcut="↵">
                开始练习
              </Button>
              <Button shortcut="A">
                <Sparkles />问 AI
              </Button>
              <Button variant="primary">
                下一题
                <ArrowRight />
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="更多">
                <Ellipsis />
              </Button>
              <Button size="icon" aria-label="搜索">
                <Search />
              </Button>
              <Button size="icon-lg" variant="surface" aria-label="设置">
                <Settings />
              </Button>
            </Row>
            <Row label="状态">
              <Button loading>
                <Check />
                保存
              </Button>
              <Button variant="primary" loading>
                <RotateCcw />
                同步
              </Button>
              <Button disabled>不可用</Button>
            </Row>
          </Section>

          <Section id="tags" title="标签与状态">
            <Row label="元数据">
              <span className="text-sm text-fg-subtle">React · 中级 · 3 天前</span>
            </Row>
            <Row label="标签">
              <Tag>Agent 架构</Tag>
              <Tag dot="warning">待复习</Tag>
              <Tag variant="soft">草稿</Tag>
              <Tag variant="accent">新题</Tag>
              <Tag variant="success">已掌握</Tag>
              <Tag variant="warning">待复习</Tag>
              <Tag variant="danger">失败</Tag>
            </Row>
            <Row label="状态点">
              {(['success', 'warning', 'danger', 'accent', 'neutral', 'current'] as const).map(
                (tone) => (
                  <span key={tone} className="flex items-center gap-1.5 text-sm text-fg-muted">
                    <StatusDot tone={tone} />
                    {tone}
                  </span>
                ),
              )}
            </Row>
            <Row label="模块标识">
              {[...moduleKeys.slice(0, 8), 'local.demo/自定义模块'].map((key) => (
                <span key={key} className="flex items-center gap-2 text-sm text-fg">
                  <ModuleMark moduleKey={key} />
                  {modules.get(key)?.name ?? '自定义模块'}
                </span>
              ))}
            </Row>
            <Row label="快捷键">
              <Kbd>⌘K</Kbd>
              <Kbd>Space</Kbd>
              <Kbd>1</Kbd>
              <Kbd>←</Kbd>
              <Kbd>Esc</Kbd>
            </Row>
          </Section>

          <Section id="forms" title="表单">
            <Box padding="lg" className="grid max-w-3xl gap-6 md:grid-cols-2">
              <Field label="搜索" htmlFor="ds-search">
                <Input
                  id="ds-search"
                  placeholder="搜索题目、标签、笔记…"
                  leading={<Search />}
                  trailing={<Kbd>/</Kbd>}
                />
              </Field>
              <Field label="API Base URL" htmlFor="ds-url" hint="以 /v1 结尾的 OpenAI 兼容地址">
                <Input id="ds-url" defaultValue="https://api.deepseek.com/v1" />
              </Field>
              <Field label="API Key" htmlFor="ds-key" error="Key 格式不正确">
                <Input id="ds-key" aria-invalid defaultValue="sk-123" />
              </Field>
              <Field label="系统提示词" htmlFor="ds-prompt">
                <Textarea id="ds-prompt" placeholder="你是 iFace 的技术面试教练…" />
              </Field>
              <Composer
                className="md:col-span-2"
                placeholder="先用自己的话写下理解，不用完整……"
                toolbar={
                  <>
                    <Button variant="ghost" size="sm">
                      <Mic />
                      语音
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Lightbulb />
                      提示
                    </Button>
                    <Button variant="primary" size="sm" className="ml-auto" shortcut="⌘↵">
                      获取 AI 点评
                    </Button>
                  </>
                }
              />
            </Box>
          </Section>

          <Section id="controls" title="选择控件">
            <Row label="分段控件">
              <SegmentedControl
                label="答案视图"
                value={segment}
                onValueChange={setSegment}
                options={[
                  { value: 'answer', label: '参考答案' },
                  { value: 'mine', label: '我的版本' },
                  { value: 'check', label: '学习检查' },
                ]}
              />
              <SegmentedControl
                size="sm"
                label="掌握程度"
                value={mastery}
                onValueChange={setMastery}
                options={[
                  { value: 'danger', label: '不会', icon: <StatusDot tone="danger" /> },
                  { value: 'warning', label: '模糊', icon: <StatusDot tone="warning" /> },
                  { value: 'success', label: '掌握', icon: <StatusDot tone="success" /> },
                ]}
              />
            </Row>
            <Row label="标签页">
              <Tabs defaultValue="ai">
                <TabsList>
                  <TabsTrigger value="general">通用</TabsTrigger>
                  <TabsTrigger value="ai">AI 助手</TabsTrigger>
                  <TabsTrigger value="data">数据与同步</TabsTrigger>
                </TabsList>
              </Tabs>
              <Tabs defaultValue="answer">
                <TabsList variant="underline">
                  <TabsTrigger value="answer">参考答案</TabsTrigger>
                  <TabsTrigger value="notes">笔记</TabsTrigger>
                  <TabsTrigger value="ai">AI 讲解</TabsTrigger>
                </TabsList>
              </Tabs>
            </Row>
            <Row label="下拉选择">
              <Select
                label="状态"
                prefix="状态"
                value={status}
                onValueChange={setStatus}
                options={[
                  { value: 'all', label: '全部' },
                  { value: 'unmastered', label: '未掌握' },
                  { value: 'review', label: '待复习' },
                  { value: 'mastered', label: '已掌握' },
                ]}
              />
              <Select
                label="难度"
                placeholder="难度"
                onValueChange={() => {}}
                options={[
                  { value: '1', label: '初级' },
                  { value: '2', label: '中级' },
                  { value: '3', label: '高级' },
                ]}
              />
            </Row>
            <Row label="筛选标签">
              {['React', 'Vue', '网络', '算法'].map((chip) => {
                const on = chips.includes(chip)
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setChips((prev) => (on ? prev.filter((c) => c !== chip) : [...prev, chip]))
                    }
                    className={cn(
                      'h-7 rounded-md px-2.5 text-sm font-medium transition-colors',
                      on
                        ? 'bg-accent-subtle text-accent'
                        : 'bg-muted text-fg-muted hover:bg-muted-hover',
                    )}
                  >
                    {chip}
                  </button>
                )
              })}
            </Row>
            <Box padding="sm" className="grid max-w-xl gap-2 sm:grid-cols-3">
              {[
                ['technical', '技术面', '基础、原理与场景题'],
                ['project', '项目面', '围绕简历项目连续追问'],
                ['comprehensive', '综合面', '技术 + 项目 + 软素质'],
              ].map(([value, title, body]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={choice === value}
                  onClick={() => setChoice(value)}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-left transition-[background-color,box-shadow] duration-150 ease-pk',
                    choice === value
                      ? 'bg-accent-subtle shadow-[inset_0_0_0_1.5px_var(--ds-accent)]'
                      : 'bg-subtle hover:bg-muted',
                  )}
                >
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="block text-xs text-fg-subtle">{body}</span>
                </button>
              ))}
            </Box>
          </Section>

          <Section id="lists" title="列表与悬停">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-6">
                <ListSection title="通用" footer="语音输入使用浏览器自带的识别，不会上传录音。">
                  <ListItem
                    icon={
                      <ListIcon color="var(--ds-hue-blue)">
                        <Mic />
                      </ListIcon>
                    }
                    title="语音输入"
                    accessory={
                      <Switch
                        aria-label="语音输入"
                        checked={toggles.voice}
                        onCheckedChange={(voice) => setToggles((t) => ({ ...t, voice }))}
                      />
                    }
                  />
                  <ListItem
                    icon={
                      <ListIcon color="var(--ds-hue-violet)">
                        <Sparkles />
                      </ListIcon>
                    }
                    title="显示 AI 悬浮按钮"
                    accessory={
                      <Switch
                        aria-label="显示 AI 悬浮按钮"
                        checked={toggles.fab}
                        onCheckedChange={(fab) => setToggles((t) => ({ ...t, fab }))}
                      />
                    }
                  />
                </ListSection>
                <ListSection title="数据">
                  <ListItem
                    icon={
                      <ListIcon color="var(--ds-hue-green)">
                        <RotateCcw />
                      </ListIcon>
                    }
                    title="GitHub Gist 同步"
                    value="已连接"
                  />
                  <ListItem
                    icon={
                      <ListIcon color="var(--ds-hue-orange)">
                        <BookOpen />
                      </ListIcon>
                    }
                    title="题库管理"
                    description="3 个题库 · 865 道题"
                  />
                </ListSection>
              </div>
              <div className="space-y-2">
                <p className="px-1 text-xs font-medium text-fg-subtle">FluidHover</p>
                <Box padding="sm">
                  <FluidHover activeValue={hovered}>
                    {[
                      ['questions', '题库', <BookOpen key="i" />],
                      ['practice', '练习', <Play key="i" />],
                      ['review', '薄弱点', <RotateCcw key="i" />],
                      ['notes', '笔记', <FileText key="i" />],
                    ].map(([value, label, icon]) => (
                      <button
                        key={value as string}
                        type="button"
                        data-fluid-item=""
                        data-value={value as string}
                        onClick={() => setHovered(value as string)}
                        className={cn(
                          'relative z-10 flex h-9 items-center gap-2.5 rounded-lg px-3 text-left text-base [&_svg]:size-4',
                          hovered === value ? 'text-fg' : 'text-fg-muted',
                        )}
                      >
                        <span className="text-fg-subtle">{icon}</span>
                        {label}
                      </button>
                    ))}
                  </FluidHover>
                </Box>
              </div>
            </div>
          </Section>

          <Section id="progress" title="进度">
            <div className="grid max-w-3xl gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <Progress value={60} label="今日目标" />
                <Progress
                  size="xs"
                  label="React 模块"
                  segments={[
                    { value: 81, tone: 'fg' },
                    { value: 6, tone: 'warning' },
                  ]}
                />
                <StepProgress
                  label="本轮练习"
                  steps={['success', 'warning', 'current', 'todo', 'todo', 'todo', 'todo', 'todo']}
                />
              </div>
              <div className="flex items-center gap-4 text-sm text-fg-muted">
                {[10, 35, 63, 100].map((value) => (
                  <span key={value} className="flex items-center gap-2">
                    <ProgressRing value={value} size={16} />
                    {value}%
                  </span>
                ))}
                <Spinner />
              </div>
            </div>
          </Section>

          <Section id="surfaces" title="容器与数据">
            <StatGroup className="mb-6">
              <Stat
                label="已掌握"
                indicator={<StatusDot tone="success" />}
                value="128"
                unit="/ 865"
                hint="+23 本周"
                hintTone="positive"
              />
              <Stat
                label="待复习"
                indicator={<StatusDot tone="warning" />}
                value="17"
                hint="今日到期 5"
              />
              <Stat label="笔记" value="42" hint="+4 本周" hintTone="positive" />
              <Stat label="连续学习" value="6" unit="天" hint="最长 14 天" />
            </StatGroup>
            <div className="grid gap-4 md:grid-cols-3">
              <Box padding="md">
                <BoxHeader
                  title="今日复习"
                  description="5 道题到期，预计 15 分钟"
                  action={
                    <Button size="sm" variant="primary">
                      开始
                    </Button>
                  }
                />
                <div className="mt-4 rounded-xl bg-subtle px-4 py-3 text-sm text-fg-muted">
                  卡片里的嵌套块用 bg-subtle，不加边框。
                </div>
              </Box>
              <Box padding="md" interactive>
                <p className="text-xs text-fg-subtle">继续上次 · 2 小时前</p>
                <p className="mt-2 text-md font-semibold">
                  React 中 useEffect 与 useLayoutEffect 的执行时机有什么区别？
                </p>
                <p className="mt-3 text-xs text-fg-subtle">React · 中级 · 模糊</p>
              </Box>
              <Box padding="md" elevation="flat">
                <p className="text-sm font-medium">elevation=&quot;flat&quot;</p>
                <p className="mt-1 text-sm text-fg-muted">卡片内的一级灰色，用于侧栏或嵌套块。</p>
              </Box>
            </div>
          </Section>

          <Section id="feedback" title="反馈">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <Callout tone="success" icon={<Lightbulb />} title="面试这样说">
                  聊天机器人解决“说什么”，Agent 进一步解决“怎么做、做完没有、下一步是什么”。
                </Callout>
                <Callout icon={<Settings />} title="还没有配置 AI">
                  在设置中填写 API Key 后即可使用 AI 点评。
                </Callout>
                <Callout tone="danger">同步失败：GitHub 返回 401，请重新登录。</Callout>
                <div className="flex gap-2">
                  <Button onClick={() => toast('已复制到剪贴板')}>普通提示</Button>
                  <Button
                    onClick={() =>
                      toast.success('已同步到 GitHub Gist', { description: '共 128 条记录' })
                    }
                  >
                    成功
                  </Button>
                  <Button
                    onClick={() =>
                      toast.error('删除笔记失败', {
                        action: { label: '重试', onClick: () => toast('正在重试…') },
                      })
                    }
                  >
                    失败
                  </Button>
                </div>
              </div>
              <Box>
                {showHidden ? (
                  <EmptyState
                    icon={<Inbox />}
                    title="还没有题目笔记"
                    description="在题目页按 N 打开笔记，复盘内容会自动汇总到这里。"
                    action={
                      <Button size="sm" onClick={() => setShowHidden(false)}>
                        看看骨架屏
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Button size="sm" variant="ghost" onClick={() => setShowHidden(true)}>
                      恢复空状态
                    </Button>
                  </div>
                )}
              </Box>
            </div>
          </Section>

          <Section id="overlays" title="浮层">
            <Row>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>打开对话框</Button>
                </DialogTrigger>
                <DialogContent
                  title="清空学习记录？"
                  description="将删除所有题目的掌握状态，笔记和自定义题目不受影响。此操作无法撤销。"
                  size="sm"
                  footer={
                    <>
                      <DialogClose asChild>
                        <Button variant="ghost">取消</Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button variant="danger">清空</Button>
                      </DialogClose>
                    </>
                  }
                >
                  <Callout>建议先在「数据与同步」中导出一份备份。</Callout>
                </DialogContent>
              </Dialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button>
                    <Sparkles />
                    打开 AI 面板
                  </Button>
                </SheetTrigger>
                <SheetContent
                  title="AI 面试教练"
                  description="gpt-5.4-mini · 已连接"
                  footer={<Composer placeholder="问点什么…" textareaClassName="min-h-16" />}
                >
                  <div className="space-y-2 p-4">
                    {['分析考点', '梳理答题结构', '讲解相关知识', '模拟面试追问'].map((label) => (
                      <Button key={label} variant="secondary" className="w-full justify-start">
                        <Sparkles />
                        {label}
                      </Button>
                    ))}
                  </div>
                </SheetContent>
              </Sheet>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button>
                    题目操作
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>当前题目</DropdownMenuLabel>
                  <DropdownMenuItem shortcut="N">
                    <FileText />
                    写笔记
                  </DropdownMenuItem>
                  <DropdownMenuItem shortcut="A">
                    <Sparkles />问 AI
                  </DropdownMenuItem>
                  <DropdownMenuCheckboxItem checked>
                    <Star />
                    标为重点
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive>
                    <Trash2 />
                    重置学习记录
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Popover>
                <PopoverTrigger asChild>
                  <Button>
                    <Eye />
                    显示选项
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <p className="text-sm font-medium">题目页显示</p>
                  <SwitchRow
                    id="ds-pop-voice"
                    label="默认展开答案"
                    checked={toggles.voice}
                    onCheckedChange={(voice) => setToggles((t) => ({ ...t, voice }))}
                  />
                </PopoverContent>
              </Popover>

              <Tooltip content="分析考点" shortcut="A">
                <Button size="icon" variant="secondary" aria-label="分析考点">
                  <Sparkles />
                </Button>
              </Tooltip>
            </Row>
          </Section>

          <Section id="shell" title="应用外壳">
            <div className="flex h-[360px] flex-col overflow-hidden rounded-card bg-page shadow-card">
              <div className="flex h-13 shrink-0 items-center gap-1 bg-page/85 px-5 shadow-[0_0.5px_0_var(--ds-border)]">
                <span className="mr-2 flex items-center text-md font-semibold">iFace</span>
                {['概览', '题库', '练习', '薄弱点', '模拟面试', '工具'].map((label) => (
                  <span
                    key={label}
                    className={cn(
                      'flex h-8 items-center rounded-lg px-3 text-sm font-medium',
                      label === '题库' ? 'bg-muted text-fg' : 'text-fg-muted',
                    )}
                  >
                    {label}
                  </span>
                ))}
                <Input
                  size="sm"
                  className="ml-auto w-44"
                  placeholder="搜索题目…"
                  leading={<Search />}
                  trailing={<Kbd>⌘K</Kbd>}
                />
              </div>
              <div className="min-w-0 flex-1">
                <PageHeader
                  title={
                    <Breadcrumb
                      items={[{ label: '题库', onClick: () => {} }, { label: 'Agent 架构' }]}
                    />
                  }
                />
                <div className="p-6">
                  <PageTitle
                    title="Agent 架构"
                    description="48 道题 · 已掌握 5 · 待复习 3"
                    actions={
                      <Button variant="primary">
                        <Play />
                        练习这 12 道
                      </Button>
                    }
                  />
                </div>
              </div>
            </div>
          </Section>

          <Section id="patterns" title="组合示例">
            <SectionHeader title="题目列表" action="12 个结果" />
            <Box className="mb-8 divide-y divide-line overflow-hidden">
              {[
                [
                  'warning',
                  'Agent 的「记忆」通常分为哪几类？各自适合用什么方式实现？',
                  '中级',
                  '3 天前',
                ],
                ['neutral', 'ReAct 模式中，观察结果如何写回到 Agent 的工作记忆里？', '初级', '—'],
                ['danger', '上下文窗口不够用时，Agent 有哪些常见的记忆压缩方法？', '中级', '昨天'],
              ].map(([tone, title, level, time]) => (
                <div
                  key={title}
                  className="flex min-h-11 items-center gap-4 px-4 py-3 text-base transition-colors hover:bg-muted/60"
                >
                  <StatusDot tone={tone as 'warning'} />
                  <span className="min-w-0 flex-1 truncate">{title}</span>
                  <span className="shrink-0 text-xs text-fg-subtle">
                    {level} · {time}
                  </span>
                  <Star className="size-4 text-fg-subtle" />
                </div>
              ))}
            </Box>

            <SectionHeader title="掌握程度悬浮条" />
            <div className="flex justify-center rounded-xl bg-subtle py-10">
              <div className="flex items-center gap-1 rounded-2xl bg-elevated p-1.5 shadow-popover">
                <span className="px-2 text-xs text-fg-subtle">掌握程度</span>
                <SegmentedControl
                  label="掌握程度"
                  value={mastery}
                  onValueChange={setMastery}
                  className="bg-transparent"
                  options={[
                    { value: 'danger', label: '不会', icon: <StatusDot tone="danger" /> },
                    { value: 'warning', label: '模糊', icon: <StatusDot tone="warning" /> },
                    { value: 'success', label: '掌握', icon: <StatusDot tone="success" /> },
                  ]}
                />
                <span className="mx-1 h-5 w-px bg-line" />
                <Button variant="primary" size="md">
                  下一题
                  <ArrowRight />
                </Button>
              </div>
            </div>
          </Section>
        </main>
      </div>
    </div>
  )
}
