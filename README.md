> [!TIP]
> 近期没有新更新，一是因为没有新内容需求，重心是老功能的维护；二是项目准备从 AGC（AI 生成内容）向 UGC（用户生成内容）进行转变，旨在提供更好的学习内容，同时会保留 AI 辅助相关功能。现在有 UGC 的社区版本已经测试上线 [➡️ QFace](https://github.com/dogxii/qface)，如果您感兴趣，欢迎使用体验以及提供宝贵的反馈。未来的版本将会是两者的融合升级，让我们期待它 👀。

<div align="center">

<img src="docs/design/logo/logo.svg" width="72" alt="iFace logo" />

# iFace

**八股面试题库 · 智能刷题工具**

[立即体验](https://face.dogxi.me) · [报告问题](https://github.com/dogxii/iFace/issues) · [功能建议](https://github.com/dogxii/iFace/issues)

![Version](https://img.shields.io/badge/version-1.5.0-6366f1?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-10b981?style=flat-square)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript)

</div>

---

## 👀 预览

https://face.dogxi.me

<div align="center">
  <img src="docs/screenshots/dashboard.png" alt="概览页" width="49%" />
  <img src="docs/screenshots/practice.png" alt="练习页" width="49%" />
  <br/><br/>
  <img src="docs/screenshots/question-detail.png" alt="题目详情" width="49%" />
  <img src="docs/screenshots/settings.png" alt="设置面板" width="49%" />
</div>


## 📚 简介

iFace 是一款专为 前端/Agent/Golang 等工程师备战技术面试打造的本地刷题工具。题库、进度、AI 对话全部存储在浏览器本地，无需注册、无需服务器，打开即用。

**核心理念：** 不只是背题，而是真正理解——通过 AI 教练辅助、进度追踪和薄弱点分析，帮助你在面试中清晰表达。


## ⚡️ 功能特性

- 题库市场：内置前端 / Golang / Java / AI Agent 官方题库；在市场里搜索、预览、一键安装社区题库，或用 `owner/repo` 安装任意 GitHub 题库，作者更新后提示升级
- 发布题库：一个公开 GitHub 仓库 + `iface-bank.json` + topic `iface-bank` 就能出现在市场，附分享链接和 README 徽章（格式见 [docs/bank-format.md](docs/bank-format.md)）
- 导入题目：支持 JSON 或 Markdown，可直接粘贴 AI 生成的题目
- 智能刷题：按模块、难度、状态组合练习，先作答再看答案，附带选择题小测
- 间隔复习：根据掌握情况自动推算下次复习时间，到期题目集中出现在练习和薄弱点页
- 边看边记：题目详情右侧可停靠笔记 / AI 侧栏、左侧可停靠本模块题目列表，都不遮挡答案，宽度可拖动
- 全局搜索：`⌘K` / `Ctrl K` 搜索题目、笔记和常用命令
- 自适应布局：顶部导航栏，手机上收进菜单
- 不丢输入：JD、简历、AI 工具、模拟面试、粘贴导入等表单自动保存草稿，离开页面或刷新后还在；从题目返回题库会回到原来的位置
- AI 面试教练：拆题、评分作答、追问，模拟面试，简历 JD 诊断，AI 出题 Prompt
- 数据与进度：全部保存在浏览器本地，支持导入导出备份和 GitHub Gist 同步
- 浅色 / 深色 / 跟随系统主题，支持安装为 PWA 离线使用


## 🚀 快速开始

https://face.dogxi.me

线上版本，实时更新，支持 GitHub 登陆备份数据。

## 本地运行

```bash
# 克隆仓库
git clone https://github.com/dogxii/iFace.git
cd iFace

# 安装依赖（推荐 bun，也可用 npm/pnpm）
bun install

# 启动开发服务器
bun dev
```

访问 [http://localhost:5173](http://localhost:5173)。开发环境下打开 `/design` 可以查看全部组件和设计 token。

常用脚本：`bun run check`（Biome）、`bun run test`（Vitest）、`bun run test:e2e`（Playwright）、`bun run build`、`bun run build:cli`（打包 `iface-bank` 命令行）。

## 🧭 使用指南

### 题库市场

打开顶部「**工具**」菜单 →「**题库市场**」，搜索 GitHub 上带 `iface-bank` topic 的题库，点进去可以看到模块、难度分布和题目示例，确认后一键安装。也可以在「**题库管理**」里输入 `owner/repo`、GitHub 链接或 `iface-bank.json` 链接直接安装。社区题库由作者维护，答案里的外站图片点击后才加载。

想发布自己的题库，运行 `npx -y iface-bank init` 从模板开始，或者在「**AI 出题**」→「**交给 Agent**」复制提示词让 Claude Code、Codex 等 Agent 来写，格式见 [docs/bank-format.md](docs/bank-format.md)。

### 导入题库

内置题库在首次打开时自动加载。导入自定义题目：

1. 打开顶部「**工具**」菜单 →「**导入题目**」
2. 上传 `.json` / `.md` 文件，或直接粘贴内容（自动识别 JSON 和 Markdown）
3. 想让 AI 帮忙出题，可以在「**出题**」页复制现成的 Prompt，把 AI 的输出粘贴回导入页

<details>
<summary>自定义题库 JSON 格式</summary>

```json
[
  {
    "question": "请解释 JavaScript 中的事件循环机制",
    "answer": "事件循环是 JS 处理异步操作的核心机制...",
    "module": "JS基础",
    "difficulty": 2,
    "tags": ["异步", "事件循环", "宏任务", "微任务"]
  }
]
```

| 字段         | 类型        | 必填 | 说明                           |
| ------------ | ----------- | ---- | ------------------------------ |
| `question`   | string      | ✅   | 题目内容                       |
| `answer`     | string      | ✅   | 参考答案（支持 Markdown）      |
| `module`     | string      | ✅   | 所属模块                       |
| `difficulty` | 1 \| 2 \| 3 | ✅   | 难度：1 初级 / 2 中级 / 3 高级 |
| `tags`       | string[]    | —    | 标签（用于薄弱点聚合）         |

</details>

### 配置 AI 助手

1. 点击右上角的**齿轮图标**（或 `⌘K` 搜索「设置」）打开设置
2. 切换到「**AI 助手**」页签
3. 填入 API Key 和 Base URL，选择模型，保存
4. 在任意题目详情页按 `A` 或点「**问 AI**」，右侧侧栏里就能围绕这道题对话

> API Key 仅存储在本地浏览器，不会上传到任何服务器。

### 快捷键

| 按键 | 作用 |
| --- | --- |
| `Space` | 显示参考答案 |
| `1` / `2` / `3` | 标记 没掌握 / 大概会 / 完全掌握 |
| `←` / `→` | 上一题 / 下一题 |
| `N` / `A` | 打开或关闭右侧的笔记 / AI 侧栏 |
| `L` | 打开或收起本模块题目列表（宽屏停靠在左侧） |
| `Esc` | 关闭焦点所在的侧栏 |
| `[` | 折叠 / 展开左侧导航 |
| `⌘K` / `Ctrl K` | 全局搜索 |

笔记里 `⌘B` 加粗，`⌘↵` 切换到预览；侧栏边缘可以拖动调整宽度，双击恢复默认。

---

## 💰 赞赏项目

如果觉得这个项目对你有帮助，欢迎请我喝咖啡 ☕️

> 采取自愿原则, 收到的赞赏将用于提高开发者积极性和开发环境。

<div style="display:flex; gap:24px; align-items:center;">
  <img src="https://s2.loli.net/2022/12/29/TtNiqZnwy6ESGjO.jpg" alt="WeChat Pay" width="160" />
  <img src="https://s2.loli.net/2022/12/29/5xk8paK4wGDnAhW.jpg" alt="Alipay" width="160" />
</div>

## 🪪 License

[MIT](LICENSE) © 2026 Dogxi
