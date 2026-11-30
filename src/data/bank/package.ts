/**
 * Single-file packages: a bank with every module's questions inline. Used for exports,
 * backups and `iface-bank pack`.
 */
import { BANK_FORMAT, BANK_SCHEMA_URL, type BankQuestion } from './schema'
import type { ResolvedBank } from './validate'

/** Single-file `iface-bank@1` package: the manifest with every module's questions inline. */
export interface InlineBankPackage {
  $schema?: string
  format: typeof BANK_FORMAT
  name: string
  description?: string
  version: string
  license: string
  authors?: string[]
  language?: string
  tags?: string[]
  homepage?: string
  modules: {
    id: string
    name: string
    description?: string
    icon?: string
    color?: string
    questions: BankQuestion[]
  }[]
}

export function resolvedToPackage(bank: ResolvedBank): InlineBankPackage {
  return {
    $schema: BANK_SCHEMA_URL,
    format: BANK_FORMAT,
    name: bank.name,
    ...(bank.description ? { description: bank.description } : {}),
    version: bank.version,
    license: bank.license,
    ...(bank.authors.length ? { authors: bank.authors } : {}),
    ...(bank.language !== 'zh-CN' ? { language: bank.language } : {}),
    ...(bank.tags.length ? { tags: bank.tags } : {}),
    ...(bank.homepage ? { homepage: bank.homepage } : {}),
    modules: bank.modules
      .filter((mod) => mod.questions.length > 0)
      .map((mod) => ({
        id: mod.id,
        name: mod.name,
        ...(mod.description ? { description: mod.description } : {}),
        ...(mod.icon ? { icon: mod.icon } : {}),
        ...(mod.color ? { color: mod.color } : {}),
        questions: mod.questions,
      })),
  }
}
