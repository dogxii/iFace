import { describe, expect, it } from 'vitest'
import {
  buildAgentPrompt,
  buildCustomPrompt,
  DIFFICULTY_MIXES,
  difficultyCounts,
  PRESETS,
} from './promptPresets'

describe('prompt presets', () => {
  it('have unique ids and non-empty prompts', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length)
    for (const preset of PRESETS) expect(preset.prompt.length).toBeGreaterThan(200)
  })

  it('split difficulty counts so they always add up', () => {
    for (const { value } of DIFFICULTY_MIXES) {
      for (const count of [10, 33, 60, 101]) {
        const [a, b, c] = difficultyCounts(value, count)
        expect(a + b + c).toBe(count)
        expect(Math.min(a, b, c)).toBeGreaterThanOrEqual(0)
      }
    }
    expect(difficultyCounts('senior', 50)).toEqual([0, 30, 20])
  })

  it('builds a custom prompt with module, counts and extra context', () => {
    const prompt = buildCustomPrompt({
      module: 'Rust',
      count: 40,
      mix: 'standard',
      extra: '侧重所有权',
    })
    expect(prompt).toContain('Rust')
    expect(prompt).toContain('- 初级：12 道')
    expect(prompt).toContain('- 中级：20 道')
    expect(prompt).toContain('侧重所有权')
  })
})

describe('buildAgentPrompt', () => {
  it('asks the agent to use the CLI and to validate until it passes', () => {
    const prompt = buildAgentPrompt({
      module: 'Rust',
      count: 60,
      mix: 'standard',
      extra: '- 所有权',
    })
    expect(prompt).toContain('npx -y iface-bank init . --name "Rust 面试题"')
    expect(prompt).toContain('npx -y iface-bank validate')
    expect(prompt).toContain('初级 18 道、中级 30 道、高级 12 道')
    expect(prompt).toContain('- 所有权')
    expect(prompt).toContain('topic `iface-bank`')
  })

  it('falls back to a default topic and keeps the name short', () => {
    expect(buildAgentPrompt({ module: ' ', count: 20, mix: 'beginner', extra: '' })).toContain(
      '主题是「JS基础」',
    )
    const long = buildAgentPrompt({ module: 'x'.repeat(60), count: 20, mix: 'beginner', extra: '' })
    expect(long).toContain(`--name "${'x'.repeat(40)}"`)
  })
})
