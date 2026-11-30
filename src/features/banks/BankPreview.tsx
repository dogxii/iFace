import { TriangleAlert } from 'lucide-react'
import { DifficultyTag } from '@/components/DifficultyBars'
import { difficultyCounts } from '@/features/market/marketPage'
import type { InstallPlan } from '@/lib/banks/install'
import type { Difficulty } from '@/types'
import { Callout, cn } from '@/ui'
import { diffSummary, issueText, sampleQuestions } from './bankPage'

const DIFFICULTY_FILL = ['bg-success', 'bg-warning', 'bg-danger']
const DIFFICULTY_NAME = ['初级', '中级', '高级']

/**
 * What a bank contains, before installing it: description, update diff, modules, sample
 * questions and validation issues. `detailed` (the market page) lists every module with its
 * question count and shows the difficulty mix.
 */
export function BankPreview({ plan, detailed = false }: { plan: InstallPlan; detailed?: boolean }) {
  const bank = plan.remote.validation.bank
  return (
    <div className="flex flex-col gap-5">
      {bank ? (
        <>
          {bank.description && !detailed ? (
            <p className="text-sm leading-relaxed text-fg-muted">{bank.description}</p>
          ) : null}

          {plan.diff ? (
            <Callout
              tone={plan.removedWithData > 0 ? 'warning' : 'neutral'}
              title={diffSummary(plan.diff)}
            >
              {plan.removedWithData > 0
                ? `移除的题目里有 ${plan.removedWithData} 道有学习记录或笔记。这些数据会保留，但题目不再显示。`
                : '学习记录、笔记和标注都会保留。'}
            </Callout>
          ) : null}

          {detailed ? (
            <>
              <section className="flex flex-col gap-2.5">
                <h3 className="text-xs font-medium text-fg-subtle">难度分布</h3>
                <DifficultyMix counts={difficultyCounts(bank)} />
              </section>
              <section className="flex flex-col gap-2">
                <h3 className="text-xs font-medium text-fg-subtle">{bank.modules.length} 个模块</h3>
                <ul className="grid gap-x-6 sm:grid-cols-2">
                  {bank.modules.map((mod) => (
                    <li
                      key={mod.id}
                      className="flex items-baseline gap-2 border-b border-line py-2 text-sm"
                    >
                      <span className="min-w-0 flex-1 truncate text-fg">{mod.name}</span>
                      <span className="shrink-0 text-xs text-fg-subtle tabular-nums">
                        {mod.questions.length} 题
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <section className="flex flex-col gap-2">
              <h3 className="flex items-baseline justify-between text-xs text-fg-subtle">
                <span className="font-medium">{bank.modules.length} 个模块</span>
                <span className="tabular-nums">
                  {bank.questionCount} 道题 · {bank.license}
                </span>
              </h3>
              <p className="text-sm leading-relaxed text-fg">
                {bank.modules.map((mod) => mod.name).join('、')}
              </p>
            </section>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-medium text-fg-subtle">题目示例</h3>
            <ul className="flex flex-col gap-2.5">
              {sampleQuestions(bank, detailed ? 5 : 3).map((item) => (
                <li key={`${item.module}-${item.question}`} className="flex gap-2.5">
                  <span className="mt-2 size-1 shrink-0 rounded-full bg-fg-subtle" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm text-fg">{item.question}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-subtle">
                      {item.module}
                      {detailed ? (
                        <DifficultyTag
                          value={item.difficulty as Difficulty}
                          className="h-4.5 px-1.5 text-2xs"
                        />
                      ) : (
                        ` · ${DIFFICULTY_NAME[item.difficulty - 1]}`
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}

      <IssueList
        tone="danger"
        title={bank ? `${plan.errors.length} 处内容会被跳过` : '无法安装'}
        items={plan.errors.map(issueText)}
        open={!bank}
      />
      <IssueList
        tone="warning"
        title={`${plan.warnings.length} 条提醒`}
        items={plan.warnings.map(issueText)}
      />
    </div>
  )
}

function DifficultyMix({ counts }: { counts: [number, number, number] }) {
  const total = counts[0] + counts[1] + counts[2]
  if (total === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2 overflow-hidden rounded-full bg-muted">
        {counts.map((count, index) =>
          count > 0 ? (
            <span
              key={DIFFICULTY_NAME[index]}
              className={DIFFICULTY_FILL[index]}
              style={{ width: `${(count / total) * 100}%` }}
            />
          ) : null,
        )}
      </div>
      <p className="flex gap-4 text-xs text-fg-muted">
        {counts.map((count, index) => (
          <span key={DIFFICULTY_NAME[index]} className="flex items-center gap-1.5">
            <span className={cn('size-2 rounded-full', DIFFICULTY_FILL[index])} />
            {DIFFICULTY_NAME[index]}
            <span className="text-fg-subtle tabular-nums">{count}</span>
          </span>
        ))}
      </p>
    </div>
  )
}

function IssueList({
  tone,
  title,
  items,
  open = false,
}: {
  tone: 'warning' | 'danger'
  title: string
  items: string[]
  open?: boolean
}) {
  if (items.length === 0) return null
  return (
    <details className="group -mt-2 rounded-lg border border-line" open={open}>
      <summary
        className={cn(
          'flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-xs font-medium select-none',
          tone === 'warning' ? 'text-warning' : 'text-danger',
        )}
      >
        <TriangleAlert className="size-3.5" />
        {title}
        <span className="ml-auto font-normal text-fg-subtle group-open:hidden">展开</span>
      </summary>
      <ul className="max-h-40 overflow-y-auto border-t border-line px-3 py-2 text-xs leading-relaxed text-fg-muted">
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: messages may repeat
          <li key={index} className="py-0.5">
            {item}
          </li>
        ))}
      </ul>
    </details>
  )
}
