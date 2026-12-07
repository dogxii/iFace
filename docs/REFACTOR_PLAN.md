# iFace 重构优化计划（v1.5 草案）

> 基于 `main@f60c0a5` 的代码分析，2026-11-20

## 一、现状

| 指标 | 数据 |
| --- | --- |
| 源码规模 | `src/` 约 3.4 万行，`scripts/` 约 4400 行 |
| 超大文件 | `QuestionDetail.tsx` **6689 行**、`SettingsDrawer.tsx` 3595、`PromptPage.tsx` 2461、`QuestionList.tsx` 2155、`Dashboard.tsx` 1964、`MockInterview.tsx` 1606、`ImportPage.tsx` 1557、`AIPanel.tsx` 1351、`gistSync.ts` 1213 |
| 样式 | 约 1200 处 `style={{}}` 内联样式，`className` 只有约 280 处，Tailwind 基本没用起来 |
| 测试 | 没有单元测试，只有一组 `scripts/check*.ts` 冒烟脚本 |
| Lint | `bun run check` 现在有 2 个格式错误（`Tools.tsx`、`OnboardingGuide.tsx`） |
| 构建 | 能通过；`QuestionDetail` chunk 134 KB，`MarkdownRenderer` chunk 340 KB |
| PWA 预缓存 | 90 个文件，**约 6 MB**，其中题库和 learning-checks 的 JSON 约 4.6 MB（46 个文件） |

## 二、主要问题（按影响排序）

1. **Store 不是真正的单例**
   `useStudyStore` / `useAIStore` / `useAuthStore` 都是 `useReducer` 写的 hook，每调用一次就是一份独立状态，靠模块级 listener 和 BroadcastChannel 互相广播来"同步"。
   - `useStudyStore()` 在 9 处被调用，每个实例挂载时都会**从 IndexedDB 读一遍全部学习记录**。
   - reducer 里直接写 localStorage，是有副作用的；在 `StrictMode` 下会执行两次。
   - 状态可能出现短暂不一致，比如某个实例还没收到 `INIT`。
2. **页面组件过大，逻辑和 UI 混在一起**
   `QuestionDetail.tsx` 一个文件里塞了笔记编辑器、答案划线批注（Range/Selection 计算）、作答评分、模块题目抽屉、AI 抽屉、会话进度、快捷键等十几个子功能，`useState/useEffect/useRef` 出现了 100 多次，很难改，也没法测。
3. **样式体系不统一**：内联样式、`index.css`（1000 行）和 Tailwind 三种写法并存，重复样式很多，主题和暗色模式维护成本高。
4. **持久化散落各处**：localStorage key（`iface_*`）分散在 store、页面和组件里，没有统一的版本号和迁移逻辑；IndexedDB 访问也有多处直接全量读取（`SettingsDrawer` 里有 3 处 `getAllQuestions + getAllStudyRecords`）。
5. **PWA 首次安装太重**：6 MB 预缓存里大部分是用户未必会用到的题库 JSON。
6. **缺少安全网**：没有单测和 CI，重构的回归风险全靠手动点。

## 三、原则

- **数据兼容**：数据格式（IndexedDB、localStorage、备份 JSON、Gist 同步格式）向后兼容，必要时写迁移。
- **小步提交，每步可验证**：每个 PR 都要通过 `check + test + build + 冒烟脚本`。
- **先建安全网，再动结构**。
- 为后续和 QFace（UGC）融合留好数据层接口，但不提前实现。
- **界面整体改版**：视觉和布局按「设计方向」重做，功能和数据保持不变。

## 设计方向

> **2.0 起跟随 PawKit**（2026-12）：先是外观回到 1.4（1.5 的侧栏 + 细线风格读起来累），随后整体换成 Dogxi 的组件库 [PawKit](https://ui.dogxi.me) 的设计语言。规则、token 对照和写法见 [`docs/design/PAWKIT.md`](design/PAWKIT.md)，那份是现行标准；`docs/design/mockup.html` 是 1.5 的旧参考稿，仅供对照。

- **风格**：安静、柔软、有手感。浅灰页面底（`#f9f9fb`）上放白色卡片，靠一圈 0.5px 的阴影环和柔和阴影分层，不用边框；文字是三级灰；只有一个蓝色强调色（`#0a7cff`），用在主操作、选中态和链接；绿色只表示已掌握 / 成功，红色只表示删除 / 错误，琥珀色只标「待复习」。
- **少即是多**：能删就删；去掉重复标题意思的副标题和说明文字；元数据（模块、难度、标签）写成用「 · 」连接的灰色文字，不堆彩色小标签。
- **字体**：Inter（只打包拉丁字符子集，48 KB）+ 苹方 / 微软雅黑；页面标题 24px 半粗，正文 14px，卡片标题和答案 15px，答案行高 1.8。
- **布局**：顶部吸顶导航栏（灰色文字链接，悬停高亮会滑到指针下、停在当前页），页面内容居中，最大宽度 1160px。题目详情为单栏卡片 + 右侧目录；题库为左侧筛选栏 + 列表；设置为 iOS 式分组列表。
- **动效**：按下缩到 0.97；浮层（对话框、抽屉、菜单、提示）用弹簧曲线弹出；选中块（分段控件、标签页、导航高亮）平滑滑动；页面内容不做入场动画，任何动效不超过 400ms。
- **暗色模式**：同一套 token 切换，暗色分层更明显。
- **组件库**：`src/ui` 按 PawKit 源码移植（shadcn 方式，代码在本仓库），保留 iFace 原有组件 API；开发环境 `/design` 展示全部组件。

## 四、分阶段计划

### 阶段 0：基线与安全网（约 1–2 天）
- [x] 修掉现有 2 个 Biome 格式错误
- [x] 接入 **Vitest**（`bun run test`），已覆盖 `data/schema`、`gistSync`（序列化与合并）、`localBackup`、`feedbackNote`、`practiceSession`、`questionVisibility`、`learningCheck`；`questionLoader` 依赖 IndexedDB，留到阶段 2 抽出纯函数后再测
- [x] 用 **Playwright** 写 E2E 冒烟测试（`bun run test:e2e`）：加载内置题库 → 打开题目 → 标记掌握并刷新后保留；写笔记、导出备份在页面重建时补上
- [x] 加 GitHub Actions：`check / test / build`

### 阶段 1：设计系统与组件库（约 3–4 天）
- [x] 设计 token：颜色、字号、间距、圆角、阴影、动效，写进 Tailwind v4 `@theme`，亮色 / 暗色各一套
- [x] 基础组件：Button、IconButton、Tag、Kbd、Input、Textarea、Select、Switch、SegmentedControl、Progress、Box/Card、EmptyState、Skeleton、Spinner
- [x] 交互组件（Radix）：Dialog、Sheet（抽屉）、DropdownMenu、Popover、Tooltip、Tabs、Select、Toast
- [x] CommandPalette（⌘K）：全局搜索题目、笔记和命令
- [x] 应用外壳组件：Sidebar、SidebarItem、PageHeader、Breadcrumb、PageTitle（接入路由在阶段 3）
- [x] 开发环境 `/design` 展示页，覆盖全部组件和状态，亮色 / 暗色对照
- 验收：组件全部有类型和变体，`/design` 页截图对齐设计稿

### 阶段 2：状态层重写（约 2–3 天）
- [x] 每个 store 改成**模块级单例 + `useSyncExternalStore`**（或引入 `zustand`，约 1 KB），组件通过 selector 订阅，减少无关重渲染
- [x] reducer 改为纯函数，持久化放到 store 的 subscribe 里统一处理
- [x] 新建 `lib/storage.ts`：集中管理所有 `iface_*` key，带 schema 校验和版本迁移
- [x] 跨标签页同步保留 BroadcastChannel，但只在 store 层做一次
- 验收：IndexedDB 学习记录全量读取从每页约 N 次降到 1 次；已有用户数据零迁移失败
- 结果：切换 5 个页面时学习记录全量读取从 16 次降到 1 次；存储格式未变，无需迁移
- [x] 新增 `src/data/source.ts` 数据源接口（本地 IndexedDB 实现），为接入 QFace 后端预留；新页面通过它读写数据
- 顺带修复：多个 AI store 实例互相覆盖聊天记录；Gist 拉取 / 备份导入后已打开页面不刷新学习记录；离线启动时被自动登出 GitHub

### 阶段 3：页面重建（拆分大文件 + 新界面，约 6–8 天）
拆文件的同时用新组件重建页面，结构重构和视觉改版一次完成。
改成按功能组织的目录结构：

```
src/
  app/                  # App、路由、全局 Provider
  features/
    question-detail/
      QuestionDetailPage.tsx
      notes/            # 笔记编辑器、图片、格式化工具栏
      annotations/      # 划线/批注：纯函数 range 计算 + 组件
      answer/           # 作答输入、AI 评分面板
      module-drawer/
      session/          # 刷题会话进度、连击庆祝
    settings/           # 按 tab 拆分 SettingsDrawer
    practice/  dashboard/  question-list/  import/  prompt/  mock-interview/  tools/
  shared/
    ui/  hooks/  lib/
  store/  types/
```

- [ ] `QuestionDetail` → 页面壳不超过 400 行（目前约 800 行）；划线/批注、会话导航、目录等纯函数已抽出并补测试
- [x] `SettingsDrawer` → `features/settings/` 每个 tab 一个文件，数据导入导出逻辑在 `settingsData.ts`（有测试）
- [x] `PromptPage` / `QuestionList` / `Dashboard` / `MockInterview` / `ImportPage` 照同样方式拆：页面组件 + 纯函数模块 + 单元测试
进度：
- [x] 应用外壳：侧边栏（桌面）+ 顶栏与抽屉菜单（移动端），设置改为全局共享
- [x] 概览：继续上次、今日目标、统计、今日推荐、活跃度热力图、模块进度、最近笔记
- [x] 题库：分类侧栏、搜索（含笔记）、筛选与排序、筛选标签；URL 作为唯一筛选状态
- [x] 题目详情：6.7k 行拆成 8 个文件；新页头、题目区、吸底的掌握程度按钮、底部导航
- [x] 题目详情（续）：作答框、笔记抽屉、AI 抽屉、模块抽屉、批注工具条换成新组件
- [x] 题目详情（收尾）：长答案右侧目录栏（≥1440px）；`QuestionDetailPage.tsx` 从 1.6k 行拆到约 800 行（`useAnswerOverride` / `useAnswerAnnotations` / `useDetailHotkeys`、`sessionNav.ts` 有测试）
- [x] AI 对话、学习检验、Markdown 渲染改用 token 类名（`aiChat.tsx`、`learningCheck.tsx`、`styles/markdown.css`），`index.css` 中的旧 CSS 变量别名已删除
- [x] 交互迭代：左侧导航可拖动宽度、可折叠为图标栏（`[`，状态持久化）；笔记与 AI 合并为题目详情右侧可停靠、可拖动宽度的侧栏（移动端为底部面板），笔记编辑优先并修复自动保存丢字；目录栏改用容器查询，自动适应导航和侧栏宽度
- [x] 其他页面同样思路：本模块题目列表改为可停靠左侧栏（与右侧栏自动分配宽度）；表单草稿统一用 `useDraft` 持久化（JD 诊断、AI 工具、模拟面试、导入、出题、练习）；题库返回恢复滚动位置与加载条数、自动加载、筛选栏吸顶；移动端练习页底部操作栏；修复移动端横向溢出
- [x] 2.0 视觉回到 1.4：顶部导航栏取代侧栏（删除侧栏宽度 / 折叠及 `[` 快捷键），统一 `Page` + `PageTitle` 页头，概览统计卡片、题库卡片列表、详情卡片、彩色难度标签，系统字体
- [x] 去掉页面内容入场动画：切题同步渲染、无淡入 / 缩放；加载占位延迟显示（`useDelayedFlag`）；浮层动画缩短
- [x] 滚动条：`scrollbar-gutter: stable` + 标准 `scrollbar-color`，修复打开对话框时 Radix 滚动锁定导致的横向抖动；面板内滚动 `overscroll-behavior: contain`
- [x] 练习：快速开始（到期复习 / 待复习 / 学新题 / 随机）、模块选择、题量与随机顺序
- [x] 间隔复习：由现有记录字段推算（待复习次日、已掌握 7/14/30/60 天），不改存储
- [x] 设置：改为全局对话框，按 tab 拆分并重建（学习 / AI / 数据 / 同步）
- [x] 薄弱点、模拟面试、导入、出题、AI 工具箱、JD 诊断：全部用新组件重建，旧页面和 `LegacyPage` 已删除
- [x] 首次引导：Radix 对话框重建，保留作者文案和 `iface_onboarding_done_v1`
- [x] 删除旧组件库 `components/ui/index.tsx`、`components/layout/` 和 `index.css` 中不再使用的旧样式类
- [x] 旧 CSS 变量先指向新 token 过渡，组件迁移完成后已删除
- 验收：单文件原则上不超过 600 行；功能不变，E2E 通过；亮色 / 暗色截图检查

### 阶段 4：数据与性能（约 2 天）
- [x] PWA：题库与学习检测 JSON 不再预缓存，改为 `NetworkFirst` 运行时缓存；预缓存从 6.5 MB（104 项）降到 1.6 MB。同时修复同源 runtime 路由用 RegExp 永远匹配不上的问题
- [ ] `db.ts` 收敛为 repository 层（questions / records / notes），给 SettingsDrawer 等调用方提供按需查询
- [x] 入口 chunk：设置对话框、Gist 同步按需加载，React 单独分包；入口从 613 kB 降到 325 kB，构建不再有大 chunk 警告
- [ ] Markdown：`rehype-highlight` 会静态引入 lowlight 的 `common` 语言集，传 `languages` 无法减小体积；需要自写 rehype 插件直接用 lowlight 才能裁剪（chunk 已懒加载，优先级低）
- [ ] 长列表（QuestionList）评估是否需要虚拟滚动
- 验收：Lighthouse 性能分和首屏 JS 体积给出对比数据

### 阶段 5：收尾（约 1 天）
- [x] 更新 `AGENTS.md`、README（功能、使用说明、预览截图），以及目录结构说明
- [x] 修复 `scripts/check*.ts` 中指向已删除文件的检查；PWA 检查改为校验运行时缓存策略；恢复设置中的版本号展示
- [x] 清理无用的资源：删除 `src/assets/react.svg`、`public/vite.svg`；根目录 `origin-icon.png` 是图标源文件，保留
- [x] 版本号切到 1.5.0（`package.json`、README 徽章、Roadmap），发布说明 `docs/RELEASE_NOTES_1.5.md`，验收记录 `docs/SMOKE_RESULT_1.5.0.md`（门禁脚本通过 `scripts/releaseRecord.ts` 指向它）
- [ ] 发布 v1.5.0，`check:all` 全部通过。剩余需要维护者完成：
  - `check:external-records`：用真实 AI Key / Gist Token 重新运行 `smoke:external:ai`、`smoke:external:gist`
  - 按 `SMOKE_TEST.md` 人工验收，把验收记录和发布说明改为正式状态

## 五、分支与发布

- 在 `refactor/v1.5` 分支上开发，每个阶段（或每个拆分子任务）单独开 PR 合进这个分支，最后合到 `main`
- PR 标题和描述用中文，写明是否涉及 IndexedDB、localStorage 或题库 JSON 的变更（遵循 AGENTS.md）

## 六、待确认的问题

已确认：

1. 状态管理用 zustand。
2. 为 QFace 预留数据源接口，只实现本地版本。
3. 「下次复习时间」本次做，由现有记录字段（状态、复习次数、更新时间）计算，不改存储结构。
