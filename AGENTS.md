# Repository Guidelines

## Project Structure & Module Organization

iFace is a Vite React 19 + TypeScript app. Main code lives in `src/`:

- `src/app/` holds the app shell (sticky top navigation bar, phone menu sheet), error boundary and PWA update prompt. Pages render inside `Page` (the centered 1160px column) with a `PageTitle` row from `src/ui`. Sizing rules for the detail page's docked panels live in `src/app/layout.ts`; use `ResizeHandle` from `src/ui` for any new resizable panel and register new localStorage keys in `src/lib/storage.ts`.
- `src/features/<feature>/` holds route screens and their logic, e.g. `dashboard/`, `question-list/`, `question-detail/`, `practice/`, `settings/`. Keep pure logic in a sibling `*.ts` module with a `*.test.ts` next to it, and keep the page component focused on layout.
- `src/ui/` is the component library (Radix primitives + Tailwind, variants via `cva`), ported from Dogxi's PawKit (https://ui.dogxi.me). Use it for all UI, and follow the rules and recipes in `docs/design/PAWKIT.md`: no bordered containers, gray steps instead of lines, one blue accent, gray metadata text instead of tag pills.
- `src/components/ui/` holds the Markdown renderer (element styles in `src/styles/markdown.css`) and the speech input button; do not add new components there.
- `src/styles/tokens.css` defines design tokens (`bg-page`, `bg-canvas`, `bg-muted`, `text-fg-muted`, `border-line`, `bg-accent`, …) for light and dark themes, with PawKit's values. Prefer tokens over inline `style={{}}` and raw colors.
- `src/pages/DesignSystem.tsx` is the dev-only `/design` showcase.
- `src/store/` contains app stores, and `src/hooks/` contains React hooks. Use `useDraft` for form input that would hurt to lose (saved under `iface_draft:<scope>`).
- `src/lib/` contains IndexedDB, question loading, and sync helpers.
- `src/types/` and `src/data/` hold shared types and schemas. `src/data/bank/` is the `iface-bank@1` question bank package format (ids, zod schema, Markdown question files, validator); keep it free of app imports. After changing its schema run `bun run build:bank-schema` and commit `public/schema/iface-bank-1.json`. The spec for authors is `docs/bank-format.md`, the agent summary is `public/llms.txt`, and the 2.0 plan is `docs/BANK_MARKET.md`.
- `banks/official/<name>/` holds the official banks as source (`iface-bank.json` manifest, Markdown `questions/` and `checks/`); `bun run build:banks` generates `public/banks/` (one JSON per bank plus `official.json`), which `bun run check:questions` verifies. Installed banks live in IndexedDB; the library store is `src/store/useLibraryStore.ts` and bank install / import / export code is in `src/lib/banks/`.
- `packages/iface-bank/` is the `iface-bank` npm CLI (init / validate / pack / stats). It imports `src/data/bank` directly; `bun run build:cli` bundles it into `dist/cli.js` with zero dependencies and copies `templates/bank/` (the repository template `init` writes, kept passing validation by the CLI tests). Publishing is the tag-triggered `.github/workflows/publish-cli.yml`.
- `src/compat/` holds time-boxed upgrade code for older data. Every file starts with `// COMPAT: remove after YYYY-MM-DD` (inline compat lines elsewhere carry the same comment); `bun run check:compat` fails once a date passes, so delete it then.
- `api/auth.js` is the Vercel auth endpoint. `api/market.js` is the cached GitHub proxy for the bank market (search, latest sha, bank files at a sha); its pure helpers live in `api/_market.js` with tests next to it (files starting with `_` are not deployed). The market UI is `src/features/market/` (`/market`, `/market/gh/:owner/:repo`, `/market/url?src=`), featured and blocked repos are in `public/market-curation.json`.

Keep generated or temporary source material in `tmp/` unless it becomes product content.

## Build, Test, and Development Commands

Use Bun for package and script commands.

- `bun install` installs dependencies from `bun.lock`.
- `bun dev` starts the Vite dev server at `http://localhost:5173`.
- `bun run build` runs TypeScript checks and creates the production Vite build.
- `bun run preview` serves the built app.
- `bun run check` runs Biome without writing changes.
- `bun run lint` runs `biome check --write .` and may modify files.
- `bun run format` formats files with Biome.
- `bun run test` runs Vitest unit tests (`src/**/*.test.ts`); `bun run test:e2e` runs Playwright smoke tests in `e2e/`.
- In `bun dev`, open `/design` to see every component and token in light and dark mode (not included in production builds).
- `bun run check:all` is the release gate: it adds the `scripts/check*.ts` checks (version sync, official banks, compat expiry, AI, PWA output, docs) and requires fresh external smoke records (`bun run smoke:external:ai` / `smoke:external:gist`, real credentials, at most 7 days old).

## Coding Style & Naming Conventions

Biome is the source of truth. Use 2-space indentation, 100-character lines, single quotes, no required semicolons, trailing commas in JavaScript/TypeScript, and no trailing commas in JSON. Name components and pages in `PascalCase`, hooks as `useSomething`, and stores as `useSomethingState` (in files named `useSomethingStore.ts`). Keep route screens in `src/features/` and reusable UI in `src/ui/`.

Keep the app fast and calm: no entrance animations on page content (question switches, cards, messages, lists). Motion is for overlays (dialogs, sheets, menus, toasts, which spring in), press feedback (buttons scale to 0.97) and gliding selection highlights, and nothing runs longer than 400ms. Delay loading placeholders with `useDelayedFlag` so fast loads never flash a spinner or skeleton.

## Testing Guidelines

Before submitting changes, run `bun run check`, `bun run test` and `bun run build`; run `bun run test:e2e` for changes that touch pages or data flow. Place unit tests next to the code under test as `*.test.ts`. For UI changes, also manually verify importing into a local bank, practicing, viewing details, settings, and AI configuration paths in both themes.

The visual direction is documented in `docs/design/PAWKIT.md`.

## Commit & Pull Request Guidelines

Git history and README use Conventional Commits, for example `feat: update content and fix lint build issues`, `fix: fix synchronization issues`, and `chore: refactor gistSync`. Keep messages imperative and scoped to one concern.

Pull requests should include a short summary, validation commands run, linked issues when applicable, and screenshots for visible UI changes. Mention data migration, IndexedDB, localStorage, or bundled bank (`banks/official/`, `public/banks/`) changes explicitly.

Pull request titles and descriptions should be written in Chinese.

## Security & Configuration Tips

Do not commit secrets. Use `.env.example` as the public template, and keep API keys in local browser settings or environment-specific configuration. Treat imported question JSON as untrusted input and validate changes against the existing schema before publishing.
