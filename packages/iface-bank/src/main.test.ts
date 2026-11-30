import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveBank } from '../../../src/data/bank/validate.ts'
import pkg from '../package.json'
import { bankStats, initBank, validateBank, validationJson } from './commands.ts'
import { main } from './main.ts'
import { VERSION } from './version.ts'

const TEMPLATE = resolve(__dirname, '../../../templates/bank')

let dir: string
let output: string[]

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'iface-bank-'))
  output = []
  vi.spyOn(console, 'log').mockImplementation((line: string) => output.push(line))
  vi.spyOn(console, 'error').mockImplementation((line: string) => output.push(line))
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(dir, { recursive: true, force: true })
})

it('keeps the version in sync with package.json', () => {
  expect(VERSION).toBe(pkg.version)
})

describe('init', () => {
  it('creates a template that passes validation without warnings', async () => {
    const files = initBank({ dir, templateDir: TEMPLATE, name: 'Go 面试', author: 'alice' })
    expect(files).toContain('iface-bank.json')
    expect(files).toContain('.github/workflows/validate.yml')
    const result = await validateBank(dir)
    expect(result.issues).toEqual([])
    expect(result.bank).toMatchObject({ name: 'Go 面试', authors: ['alice'], questionCount: 2 })
    expect(result.bank?.modules[0].questions[1].checks).toHaveLength(1)
    const readme = readFileSync(join(dir, 'README.md'), 'utf8')
    expect(readme).toContain(`/market/gh/alice/${dir.split('/').pop()}`)
  })

  it('refuses to overwrite files unless forced', () => {
    writeFileSync(join(dir, 'README.md'), 'mine')
    expect(() => initBank({ dir, templateDir: TEMPLATE })).toThrow('README.md')
    initBank({ dir, templateDir: TEMPLATE, force: true })
    expect(readFileSync(join(dir, 'README.md'), 'utf8')).not.toBe('mine')
  })
})

describe('commands', () => {
  beforeEach(() => {
    initBank({ dir, templateDir: TEMPLATE, name: '示例' })
  })

  it('validate exits 0 and reports machine-readable results', async () => {
    expect(await main(['validate', dir, '--json'], TEMPLATE)).toBe(0)
    const json = JSON.parse(output.join('\n'))
    expect(json).toMatchObject({ ok: true, errors: 0, bank: { questionCount: 2 } })
    expect(json.bank.modules).toEqual([{ id: 'basics', name: '基础', questions: 2 }])
  })

  it('validate exits 1 with the file and line of each problem', async () => {
    const file = join(dir, 'questions/basics.md')
    writeFileSync(file, readFileSync(file, 'utf8').replace('basics-002', 'basics-001'))
    expect(await main(['validate', dir], TEMPLATE)).toBe(1)
    const text = output.join('\n')
    expect(text).toMatch(/错误 questions\/basics\.md:\d+/)
    const json = validationJson(await validateBank(dir))
    expect(json.ok).toBe(false)
    expect(json.issues[0]).toMatchObject({ level: 'error', file: 'questions/basics.md' })
  })

  it('pack writes a single file the app accepts', async () => {
    const out = join(dir, 'packed.json')
    expect(await main(['pack', dir, '-o', out], TEMPLATE)).toBe(0)
    const packed = await resolveBank(readFileSync(out, 'utf8'))
    expect(packed.issues).toEqual([])
    expect(packed.bank?.questionCount).toBe(2)
    expect(packed.bank?.files).toEqual(['iface-bank.json'])
  })

  it('stats counts difficulty per module', async () => {
    const result = await validateBank(dir)
    const stats = bankStats(result.bank!)
    expect(stats).toMatchObject({ questions: 2, checks: 1, difficulty: [1, 1, 0] })
    expect(await main(['stats', dir], TEMPLATE)).toBe(0)
    expect(output.join('\n')).toContain('初级 1 (50%)')
  })

  it('explains a missing manifest', async () => {
    await expect(main(['validate', join(dir, 'questions')], TEMPLATE)).rejects.toThrow('不存在')
  })
})
