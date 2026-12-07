import {
  ArrowUpRight,
  CalendarCheck,
  CircleHelp,
  ClipboardCheck,
  FileSearch,
  FlaskConical,
  FolderKanban,
  type LucideIcon,
  MessagesSquare,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { preloadPath } from '@/lib/routePreload'
import { Page, PageTitle } from '@/ui'

interface Tool {
  title: string
  description: string
  href: string
  icon: LucideIcon
}

const SECTIONS: { title: string; tools: Tool[] }[] = [
  {
    title: '面试核心',
    tools: [
      {
        title: '模拟面试',
        description: '基于岗位 JD 和简历进行中文一问一答，结束后查看评分与改进建议。',
        href: '/mock-interview',
        icon: MessagesSquare,
      },
      {
        title: '简历 JD 诊断',
        description: '对照目标岗位，找出简历里的匹配点、风险点和可能追问。',
        href: '/tools/jd-match',
        icon: FileSearch,
      },
    ],
  },
  {
    title: '准备打磨',
    tools: [
      {
        title: '项目深挖',
        description: '拆解项目亮点、技术难点、追问清单和口语化回答。',
        href: '/tools/project-deep-dive',
        icon: FolderKanban,
      },
      {
        title: '面试问题预测',
        description: '基于简历、JD 或项目关键词预测这场面试的高概率问题。',
        href: '/tools/interview-questions',
        icon: CircleHelp,
      },
      {
        title: '自我介绍',
        description: '生成 30 秒、1 分钟、2 分钟中文面试自我介绍。',
        href: '/tools/self-intro',
        icon: UserRound,
      },
    ],
  },
  {
    title: '复盘提升',
    tools: [
      {
        title: '复盘解析',
        description: '把面试记录转成失分点、补强项和下一轮练习清单。',
        href: '/tools/review-analysis',
        icon: ClipboardCheck,
      },
      {
        title: '学习计划',
        description: '按薄弱点、面试日期和可投入时间生成补强路径。',
        href: '/tools/learning-plan',
        icon: CalendarCheck,
      },
      {
        title: 'AI 出题',
        description: '复制结构化 Prompt，让 AI 批量生成符合 iFace 格式的面试题。',
        href: '/prompt',
        icon: FlaskConical,
      },
    ],
  },
]

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link
      to={tool.href}
      onPointerEnter={() => preloadPath(tool.href)}
      onFocus={() => preloadPath(tool.href)}
      className="group relative flex flex-col gap-3 rounded-card bg-canvas p-5 shadow-card transition-[box-shadow,transform] duration-200 ease-pk outline-none hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] active:duration-75"
    >
      <tool.icon aria-hidden className="size-5 text-fg-subtle" />
      <span className="min-w-0">
        <span className="block text-md font-medium text-fg">{tool.title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-fg-muted">{tool.description}</span>
      </span>
      <ArrowUpRight className="absolute top-4 right-4 size-4 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100" />
    </Link>
  )
}

export default function ToolsPage() {
  return (
    <Page>
      <PageTitle title="AI 工具箱" />
      <div className="mt-7 flex flex-col gap-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="mb-2.5 px-1 text-sm font-medium text-fg-muted">{section.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {section.tools.map((tool) => (
                <ToolCard key={tool.href} tool={tool} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </Page>
  )
}
