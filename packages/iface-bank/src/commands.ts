/**
 * The `iface-bank` commands as functions, so they can be tested without a process.
 * Validation is the app's own (`src/data/bank`), bundled into the CLI.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { type InlineBankPackage, resolvedToPackage } from '../../../src/data/bank/package.ts'
import { BANK_MANIFEST_FILE } from '../../../src/data/bank/schema.ts'
import {
  type BankIssue,
  type BankValidation,
  type ResolvedBank,
  resolveBank,
} from '../../../src/data/bank/validate.ts'

export class CliError extends Error {}

// ─── init ─────────────────────────────────────────────────────────────────────

export interface InitOptions {
  dir: string
  templateDir: string
  /** Bank name; defaults to the folder name. */
  name?: string
  author?: string
  /** `owner/repo` for the README badge. */
  repo?: string
  force?: boolean
}

function templateFiles(root: string, dir = root): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? templateFiles(root, path) : [relative(root, path)]
  })
}

/** Copies the template into `dir`, filling in name, author and repository. */
export function initBank(options: InitOptions): string[] {
  const dir = resolve(options.dir)
  const files = templateFiles(options.templateDir).sort()
  const existing = files.filter((file) => existsSync(join(dir, file)))
  if (existing.length > 0 && !options.force) {
    throw new CliError(`这些文件已经存在：${existing.join('、')}。加 --force 覆盖。`)
  }
  const name = (options.name ?? basename(dir)).trim().slice(0, 40) || '我的题库'
  const author = options.author?.trim() || 'your-github-name'
  const repo = options.repo?.trim() || `${author}/${basename(dir)}`
  const fill = (text: string) =>
    text
      .replaceAll('{{name}}', name.replaceAll('"', '\\"'))
      .replaceAll('{{author}}', author.replaceAll('"', '\\"'))
      .replaceAll('{{repo}}', repo)
  for (const file of files) {
    const target = join(dir, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, fill(readFileSync(join(options.templateDir, file), 'utf8')))
  }
  return files
}

// ─── validate ─────────────────────────────────────────────────────────────────

/** A folder (holding `iface-bank.json`) or a manifest file → the manifest path. */
export function manifestPath(target: string): string {
  const path = resolve(target)
  if (!existsSync(path)) throw new CliError(`找不到 ${target}`)
  if (statSync(path).isDirectory()) {
    const manifest = join(path, BANK_MANIFEST_FILE)
    if (!existsSync(manifest)) {
      throw new CliError(`${relative(process.cwd(), manifest) || BANK_MANIFEST_FILE} 不存在`)
    }
    return manifest
  }
  return path
}

export async function validateBank(target: string): Promise<BankValidation> {
  const manifest = manifestPath(target)
  const root = dirname(manifest)
  return resolveBank(readFileSync(manifest, 'utf8'), async (path) =>
    readFileSync(join(root, path), 'utf8'),
  )
}

export function issueLine(issue: BankIssue): string {
  const where = [issue.file, issue.line ?? issue.path].filter(Boolean).join(':')
  const level = issue.level === 'error' ? '错误' : '提醒'
  return where ? `${level} ${where}  ${issue.message}` : `${level} ${issue.message}`
}

export function validationReport(result: BankValidation): string {
  const errors = result.issues.filter((issue) => issue.level === 'error')
  const warnings = result.issues.filter((issue) => issue.level === 'warning')
  const lines = result.issues.map(issueLine)
  if (result.bank) {
    const { bank } = result
    lines.push(
      '',
      `${bank.name} v${bank.version}：${bank.modules.length} 个模块，${bank.questionCount} 道题`,
    )
  }
  if (!result.bank) lines.push('', '✗ 题库无效，无法安装')
  else if (errors.length > 0) lines.push(`✗ ${errors.length} 个错误（这些内容安装时会被跳过）`)
  else lines.push(`✓ 校验通过${warnings.length > 0 ? `，${warnings.length} 条提醒` : ''}`)
  return lines.join('\n').trimStart()
}

/** `--json` output: stable field names an agent can act on. */
export function validationJson(result: BankValidation) {
  const errors = result.issues.filter((issue) => issue.level === 'error').length
  return {
    ok: result.bank !== null && errors === 0,
    errors,
    warnings: result.issues.length - errors,
    issues: result.issues,
    bank: result.bank
      ? {
          name: result.bank.name,
          version: result.bank.version,
          questionCount: result.bank.questionCount,
          bytes: result.bank.bytes,
          files: result.bank.files,
          modules: result.bank.modules.map((mod) => ({
            id: mod.id,
            name: mod.name,
            questions: mod.questions.length,
          })),
        }
      : null,
  }
}

// ─── pack ─────────────────────────────────────────────────────────────────────

export function packBank(bank: ResolvedBank): InlineBankPackage {
  return resolvedToPackage(bank)
}

// ─── stats ────────────────────────────────────────────────────────────────────

export interface BankStats {
  questions: number
  checks: number
  difficulty: [number, number, number]
  modules: { id: string; name: string; questions: number; difficulty: [number, number, number] }[]
}

export function bankStats(bank: ResolvedBank): BankStats {
  const total: [number, number, number] = [0, 0, 0]
  let checks = 0
  const modules = bank.modules.map((mod) => {
    const difficulty: [number, number, number] = [0, 0, 0]
    for (const question of mod.questions) {
      difficulty[question.difficulty - 1]++
      total[question.difficulty - 1]++
      checks += question.checks?.length ?? 0
    }
    return { id: mod.id, name: mod.name, questions: mod.questions.length, difficulty }
  })
  return { questions: bank.questionCount, checks, difficulty: total, modules }
}

const percent = (part: number, whole: number) =>
  whole === 0 ? '0%' : `${Math.round((part / whole) * 100)}%`

export function statsReport(bank: ResolvedBank, stats: BankStats): string {
  const [easy, medium, hard] = stats.difficulty
  const width = Math.max(4, ...stats.modules.map((mod) => mod.id.length))
  return [
    `${bank.name} v${bank.version}`,
    `题目 ${stats.questions}  学习检验 ${stats.checks}`,
    `难度  初级 ${easy} (${percent(easy, stats.questions)})  中级 ${medium} (${percent(medium, stats.questions)})  高级 ${hard} (${percent(hard, stats.questions)})`,
    '',
    ...stats.modules.map(
      (mod) =>
        `${mod.id.padEnd(width)}  ${String(mod.questions).padStart(4)} 题  ${mod.difficulty.join(' / ')}  ${mod.name}`,
    ),
  ].join('\n')
}
