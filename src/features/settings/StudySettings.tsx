import { BookOpenText, Brain, Check, type LucideIcon, PenLine, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ThemeSegmentedControl } from '@/app/themeOptions'
import { ORIGIN_LABEL } from '@/features/banks/bankPage'
import { useLibraryState } from '@/store/useLibraryStore'
import {
  type AnswerNavigationMode,
  DAILY_GOAL_DEFAULT,
  DAILY_GOAL_MAX,
  DAILY_GOAL_MIN,
  type StudyMode,
  useStudyStore,
} from '@/store/useStudyStore'
import { useUIState } from '@/store/useUIStore'
import { Button, cn, ListItem, SegmentedControl, Stat, StatGroup, toast } from '@/ui'
import { SettingsBody, SettingsGroup, StaticRow, SwitchItem } from './parts'

const STUDY_MODES: { value: StudyMode; label: string; description: string; icon: LucideIcon }[] = [
  {
    value: 'answer-first',
    label: '先答后看',
    description: '先写下自己的理解，再展开参考答案，最有助于记忆',
    icon: PenLine,
  },
  {
    value: 'answer-alongside',
    label: '边看边记',
    description: '查看答案的同时作答，作答区显示在答案卡片内',
    icon: BookOpenText,
  },
  {
    value: 'memory-only',
    label: '纯记忆',
    description: '不显示作答区，直接翻答案，快速过一遍知识点',
    icon: Brain,
  },
]

const GOAL_PRESETS = [5, 10, 20, 30, 50]

const MILESTONES = [
  { n: 3, label: '3 连击' },
  { n: 5, label: '5 连击' },
  { n: 10, label: '10 连击' },
  { n: 20, label: '20 连击' },
  { n: 50, label: '50 连击' },
]

export function StudySettings() {
  const {
    studyMode,
    setStudyMode,
    answerNavigationMode,
    setAnswerNavigationMode,
    mobileQuestionNavEnabled,
    setMobileQuestionNavEnabled,
    aiFabVisible,
    setAiFabVisible,
    streak,
    resetStreak,
    dailyGoal,
    setDailyGoal,
  } = useStudyStore()
  const banks = useLibraryState((s) => s.banks)
  const setBankEnabled = useLibraryState((s) => s.setBankEnabled)
  const closeSettings = useUIState((s) => s.closeSettings)

  return (
    <SettingsBody>
      <SettingsGroup title="外观">
        <ListItem title="主题" accessory={<ThemeSegmentedControl className="my-1" />} />
      </SettingsGroup>

      <SettingsGroup title="每日目标">
        <div className="px-4 pt-3.5 pb-4">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-base text-fg">每天</span>
            <span className="text-base font-medium text-fg tabular-nums">{dailyGoal} 题</span>
          </div>
          <input
            type="range"
            min={DAILY_GOAL_MIN}
            max={DAILY_GOAL_MAX}
            step={1}
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number.parseInt(e.target.value, 10))}
            aria-label="每日目标题数"
            className="mt-3 w-full accent-accent"
          />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {GOAL_PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDailyGoal(n)}
                className={cn(
                  'h-7 rounded-full px-3 text-sm tabular-nums transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  dailyGoal === n
                    ? 'bg-accent-subtle font-medium text-accent'
                    : 'bg-muted text-fg-muted hover:bg-muted-hover hover:text-fg',
                )}
              >
                {n} 题{n === DAILY_GOAL_DEFAULT ? '（推荐）' : ''}
              </button>
            ))}
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="答题方式">
        <div className="grid gap-2 p-2 sm:grid-cols-3">
          {STUDY_MODES.map((mode) => {
            const active = studyMode === mode.value
            return (
              <button
                key={mode.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStudyMode(mode.value)
                  toast(`已切换至「${mode.label}」`)
                }}
                className={cn(
                  'flex flex-col items-start gap-1.5 rounded-xl p-3 text-left transition-[background-color,box-shadow] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-accent-subtle shadow-[inset_0_0_0_1.5px_var(--ds-accent)]'
                    : 'bg-subtle hover:bg-muted',
                )}
              >
                <mode.icon className={cn('size-4', active ? 'text-accent' : 'text-fg-subtle')} />
                <span className="text-base font-medium text-fg">{mode.label}</span>
                <span className="text-sm leading-relaxed text-fg-muted">{mode.description}</span>
              </button>
            )
          })}
        </div>
        <ListItem
          title="切题后默认进入"
          description="题目带有自测题时，展开答案后先看哪一页"
          accessory={
            <SegmentedControl<AnswerNavigationMode>
              size="sm"
              label="切题后默认进入"
              value={answerNavigationMode}
              onValueChange={setAnswerNavigationMode}
              options={[
                { value: 'answer', label: '参考答案' },
                { value: 'check', label: '测试一下' },
              ]}
            />
          }
        />
      </SettingsGroup>

      <SettingsGroup title="题库" footer="停用的题库会从概览、题库和练习中隐藏，学习记录仍会保留。">
        {banks.length === 0 ? (
          <StaticRow>
            <span className="text-fg-subtle">暂无题库</span>
          </StaticRow>
        ) : (
          banks.map((bank) => (
            <SwitchItem
              key={bank.id}
              id={`bank-enabled-${bank.id}`}
              title={bank.name}
              description={`${ORIGIN_LABEL[bank.origin.kind]} · ${bank.modules.length} 个模块 · ${bank.questionCount} 题`}
              checked={bank.enabled}
              onCheckedChange={(enabled) => {
                void setBankEnabled(bank.id, enabled)
                toast(enabled ? `已启用「${bank.name}」` : `已停用「${bank.name}」`)
              }}
            />
          ))
        )}
        <ListItem asChild title={<span className="text-accent">安装、更新或移除题库</span>}>
          <Link to="/banks" onClick={closeSettings} />
        </ListItem>
      </SettingsGroup>

      <SettingsGroup title="题目页" footer="只影响手机等小屏幕。">
        <SwitchItem
          id="mobile-question-nav"
          title="底部切题按钮"
          description="固定显示上一题、下一题"
          checked={mobileQuestionNavEnabled}
          onCheckedChange={setMobileQuestionNavEnabled}
        />
        <SwitchItem
          id="mobile-ai-fab"
          title="AI 助手悬浮按钮"
          description="右下角显示 AI 入口，开启底部切题按钮时不显示"
          checked={aiFabVisible}
          onCheckedChange={setAiFabVisible}
        />
      </SettingsGroup>

      <SettingsGroup
        title="连刷记录"
        plain
        footer="今天连续标记的题数，跨天自动归零。"
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resetStreak()
              toast('连刷记录已重置')
            }}
          >
            <RotateCcw />
            重置
          </Button>
        }
      >
        <StatGroup className="rounded-xl">
          <Stat label="今日作答" value={streak.todayCount} unit="题" />
          <Stat label="当前连击" value={streak.currentStreak} unit="连" />
          <Stat label="历史最高" value={streak.bestStreak} unit="连" />
        </StatGroup>
        <p className="flex flex-wrap gap-x-3 gap-y-1 px-4 text-xs text-fg-subtle">
          {MILESTONES.map((m) => {
            const reached = streak.bestStreak >= m.n
            return (
              <span
                key={m.n}
                className={cn('inline-flex items-center gap-1', reached && 'text-success')}
              >
                {reached ? <Check className="size-3" aria-hidden /> : null}
                {m.label}
                {reached ? <span className="sr-only">已达成</span> : null}
              </span>
            )
          })}
        </p>
      </SettingsGroup>
    </SettingsBody>
  )
}
