# iFace v2.0.0 发布说明

> 状态：草稿。外部服务 smoke 和人工验收补齐后改为正式版本。

## iFace v2.0.0

2.0 把题库开放出来：任何人都可以把题库发布成一个 GitHub 仓库，别人在 iFace 的「题库市场」里搜索、预览、一键安装，作者更新后自动提示升级。官方题库、导入的题目和社区题库从此是同一种东西——**题库包**（`iface-bank@1`）。外观换成 PawKit 的设计语言：更安静、更有手感，1.5 的功能全部保留。

数据格式升级了（IndexedDB v9、备份 v9、Gist v9），所以用大版本号提醒：升级时自动迁移，进度、笔记、星标、划线、自定义答案和 AI 会话都会跟过来；**所有设备都要升级到 2.0**，1.x 读到 v9 的 Gist 会拒绝并提示升级，不会把数据写坏。

### 题库市场

- 顶部「工具」→「题库市场」（`/market`）：搜索 GitHub 上带 topic `iface-bank` 的公开仓库，按 Star 或最近更新排序；官方题库单独一组，没装的可以直接装回来。
- 题库详情页（`/market/gh/<owner>/<repo>`）：介绍、版本、作者、协议、各模块题数、难度分布、5 道题预览和校验问题；安装 / 更新 / 已是最新一目了然，可以复制分享链接。题库在子目录或任意 https 地址上时用 `/market/url?src=<链接>`。
- 维护者可以在 `public/market-curation.json` 里精选（置顶）或屏蔽（附原因）仓库。
- 市场搜索和题库下载走自带的缓存代理 `api/market`，国内能打开 iFace 就能装题库；代理不可用（本地开发、自部署静态托管）时自动改为直连 GitHub，再退到 jsDelivr。
- 社区题库答案里来自其他网站的图片默认不加载，显示「外部图片 · 域名，点击加载」，避免读者被追踪。

### 安装、更新和管理

- 「题库管理」（`/banks`）：输入 `owner/repo`、GitHub 链接（含子目录）或 `iface-bank.json` 链接安装；安装前先预览。
- 每天最多自动检查一次更新，也可以手动检查。更新前列出新增 / 修改 / 移除了几道题，移除的题目上有学习记录或笔记时单独提醒；学习数据始终保留。
- 题库可以上移 / 下移（决定题库页和练习页里的先后）、停用（题目和数据保留，所有页面不显示）、移除、导出为题库包；官方题库移除后可以随时装回。
- 备份恢复时自动重装 GitHub / 链接题库（GitHub 题库按备份时的 commit 安装）；Gist 同步不会自动装回别的设备上的社区题库。

### 发布自己的题库

- 格式规范 [`docs/bank-format.md`](bank-format.md)，机器可读的 JSON Schema 在 `https://face.dogxi.me/schema/iface-bank-1.json`，给 AI Agent 的说明在 `https://face.dogxi.me/llms.txt`。题目可以写成 Markdown 文件，学习检验（选择题）也可以。
- 命令行 `iface-bank`（npm，零依赖，和 iFace 用同一个校验器）：`npx -y iface-bank init` 生成仓库模板（示例题、学习检验、给 Agent 的 `AGENTS.md`、推送时自动校验的 GitHub Actions），`validate`（`--json` 给 Agent 和 CI）、`stats`、`pack`。
- 「AI 出题」新增「交给 Agent」：填好主题、题量和难度，复制提示词交给 Claude Code、Codex 等 Agent，在本地生成完整题库仓库并校验通过。
- README 徽章：「题库管理」→「分享你的题库」一键复制，读者点徽章直接到题库详情页。
- 「导入题目」改为导入到本地题库（新建或追加），本地题库可以导出成题库包再发布。

### 外观

- 整体换成 Dogxi 的组件库 [PawKit](https://ui.dogxi.me) 的设计语言：浅灰底上的白色卡片，用阴影分层而不是边框；文字是三级灰，只有一个蓝色强调色；英文和数字用 Inter（随应用打包，离线可用），中文仍是系统字体。
- 更安静：去掉了大部分边框、分隔线、彩色小标签和重复标题意思的说明文字；模块、难度、标签写成一行灰色文字。
- 更有手感：按钮按下会轻轻一缩；导航栏的悬停高亮会滑到指针下，停在当前页；分段控件和标签页的选中块会滑过去；对话框、菜单、抽屉和提示用弹簧曲线弹出。页面内容本身不做入场动画。
- 设置改成 iOS 式的分组列表；输入框、下拉框改成无边框的灰色填充。
- 布局沿用 1.4：顶部导航栏（工具收进一个菜单，手机上是右上角菜单）、居中的页面栏；题库列表左侧是可多选的难度 / 状态筛选和「题库 → 模块」分组。
- 答案仍是 15px、行高 1.8 的排版；代码块和行内代码换成灰底、去掉描边。
- 笑脸 logo 只用作网站和 PWA 图标；导航栏、新手引导和「关于」里只显示文字「iFace」。
- 1.5 的功能都在：命令面板、停靠的笔记 / AI 侧栏、本模块题目列表、目录栏、表单草稿、间隔复习、模拟面试等。

### 数据与兼容性

- **IndexedDB v8 → v9**：首次打开时一次性迁移。题目 id 带上题库前缀（`js-001` → `iface.frontend:js-001`），1.x 导入的题目按来源变成本地题库（`local.<名称>-xxxx`）；学习记录、笔记、笔记图片、划线、自定义答案、星标、模拟面试和每日推荐全部改到新 id。
- **备份 v9**：本地题库存完整内容，官方 / 社区题库只存启用状态和来源。1.x 的备份可以直接导入，自动转换。
- **Gist 同步 v9**：仍然写 `iface-backup.json`。1.x 设备读到 v9 会拒绝并提示升级；2.0 读到 v1–v8 会自动升级。
- **旧链接**：`/questions/js-001`、`/questions?module=JS基础` 这类 1.x 链接自动跳到新地址。
- 「隐藏分类」改为停用对应的官方题库。
- localStorage：不再使用 `iface_hidden_categories`（迁移时转成题库的启用状态）、`iface_sidebar_width`、`iface_sidebar_collapsed`（侧边栏换成了顶部导航栏），遗留值无影响。其余键名和格式不变。
- 兼容代码集中在 `src/compat/`，标注 2027-06-30 删除，`bun run check:compat` 到期即失败。

### 需要维护者在仓库外完成

- Vercel 环境变量 `GITHUB_MARKET_TOKEN`（fine-grained token，不勾任何仓库权限，只用来提高搜索频率上限；不配也能用，只是更容易被 GitHub 限流）。
- GitHub 仓库 secret `NPM_TOKEN`，然后推送 tag `iface-bank-v1.0.0` 发布命令行。发布之前模板里的 `npx -y iface-bank` 和题库仓库的 GitHub Actions 校验用不了。
- 用真实凭证重跑两个外部 smoke（Gist 证据需要 v9 备份）。

### 升级前确认

```bash
bun run check:all
```

`check:all` 包含 `bun run check`、`bun run test`、`bun run check:version`、`bun run check:release`、`bun run check:quality-gate`、`bun run check:docs`、`bun run check:external-records`、`bun run check:compat`、`bun run check:questions`、`bun run check:ai`、`bun run build`、`bun run check:pwa`。其中 `check:external-records` 需要先用真实凭证运行 `bun run smoke:external:ai` 和 `bun run smoke:external:gist`。

验收记录见 [SMOKE_RESULT_2.0.0.md](SMOKE_RESULT_2.0.0.md)。
