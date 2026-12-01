# iFace 2.0.0 Smoke Result

> 状态：待验收。自动门禁结果已记录（外部服务记录除外）；外部服务 smoke 和人工验收由维护者用真实凭证补齐后改为正式验收记录。

## 环境

- 日期：2026-11-30
- 应用版本：`2.0.0`
- 分支：`feat/bank-market`
- 浏览器验证：Playwright（Chromium）
- 外部服务验证：待补齐（需要真实 AI Key 和 GitHub Gist Token）

## 自动门禁

`bun run check:all` 中各子门禁的结果：

- `bun run check`：通过，Biome 检查 253 个文件无错误。
- `bun run test`：通过，Vitest 47 个文件、244 个用例（含 `api/_market.js` 和 `iface-bank` 命令行）。
- `bun run check:version`：通过，`package.json`、README 徽章、Roadmap、本记录和设置页版本展示一致。
- `bun run check:release`：通过。
- `bun run check:quality-gate`：通过，`check:all` 子门禁顺序、发版脚本和本记录的门禁列表一致。
- `bun run check:docs`：通过，README/docs 本地链接、`.env.example`、`LICENSE` 和截图资源正常。
- `bun run check:external-records`：**未通过，待补齐**。现有外部 smoke 记录超过 7 天，版本仍为 `1.4.2`，Gist 证据还是 v8 备份。
- `bun run check:compat`：通过，`src/compat/` 9 个文件，删除日期 2027-06-30。
- `bun run check:questions`：通过，4 个官方题库，1222 道题，795 道带学习检验，`public/banks/` 是最新产物。
- `bun run check:ai`：通过。
- `bun run build`：通过，无大 chunk 警告；PWA 预缓存 92 项（约 1.45 MB）。
- `bun run check:pwa`：通过，题库 JSON 走运行时缓存、不进预缓存。

额外：

- `bun run test:e2e`：通过，20 个 Playwright smoke 用例（含 1.5 数据升级、本地题库导入、模拟 GitHub 题库安装 / 更新 / 备份、题库排序、题库市场搜索 → 详情 → 安装 → 外部图片拦截、一个手机视口用例）。
- `bun run build:cli`：通过；`node packages/iface-bank/dist/cli.js` 在 Node 22 下通过软链接调用（与 npx 相同），`init`、`validate`、`stats`、`pack` 正常，模板零问题通过校验。

## 外部服务 Smoke（待补齐）

```bash
IFACE_AI_API_KEY=... IFACE_AI_MODEL=... bun run smoke:external:ai
```

```bash
IFACE_GIST_TOKEN=... bun run smoke:external:gist
```

变量名模板见 `.env.example`。

运行后会更新 `docs/external-ai-smoke-result.json` 和 `docs/external-gist-smoke-result.json`，`check:external-records` 随之通过。

## 浏览器抽样（开发过程中已覆盖）

- 外观：概览、题库列表、题目详情、练习、薄弱点、题库管理、题库市场、AI 出题在亮色、暗色和 390px 手机宽度下与 1.4.2 对照截图，导航栏和页面栏左右对齐。
- 答案排版：同一道题在 1.4.2 和 2.0 下并排截图，正文字号、行高、标题层级和行内代码一致。
- 题库市场：模拟 `api/market` 的列表、Star / 更新时间 / 协议、精选和已安装标记；详情页模块题数、难度分布、5 道示例、安装后状态；手机上安装按钮在内容之前。
- 代理回退：`vite preview` 下 `/api/market` 返回 SPA 页面（没有 `X-IFace-Market`），搜索和下载自动改走 GitHub（单元测试同时覆盖）。
- 社区题库答案里的外站图片在点击前不发请求（e2e 断言）。
- 「AI 出题」→「交给 Agent」、`/prompt?mode=agent` 入口；「分享你的题库」徽章渲染和复制。

## 人工验收（待维护者确认）

按 [SMOKE_TEST.md](SMOKE_TEST.md) 在亮色和暗色下走一遍，重点：

- [ ] 用一份真实的 1.5 数据（含导入题目、笔记、星标）升级到 2.0，进度和笔记都在
- [ ] 题库市场搜索真实 GitHub 数据，安装一个社区题库并检查更新
- [ ] 生产环境 `/api/market` 带 `X-IFace-Market: 1`，配置 `GITHUB_MARKET_TOKEN`
- [ ] 题目详情、笔记、AI 对话与作答反馈（真实模型）
- [ ] 设置：数据导出 / 导入、Gist 同步（真实 Token，两台设备都升级到 2.0）
- [ ] 发布 `iface-bank` 到 npm 后，`npx -y iface-bank init` 生成的仓库推送到 GitHub，Actions 校验通过
- [ ] 移动端主要页面
