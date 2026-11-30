/**
 * iface-bank — create, validate and pack iFace question banks.
 *
 *   iface-bank init [dir] [--name 名称] [--author github-name] [--repo owner/repo] [--force]
 *   iface-bank validate [dir|iface-bank.json] [--json]
 *   iface-bank pack [dir] [-o out.json]
 *   iface-bank stats [dir] [--json]
 */
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import {
  bankStats,
  initBank,
  packBank,
  statsReport,
  validateBank,
  validationJson,
  validationReport,
} from './commands.ts'
import { VERSION } from './version.ts'

const HELP = `iface-bank ${VERSION} — iFace 题库工具（格式 iface-bank@1）

用法：
  iface-bank init [目录]       从模板创建题库（--name 名称 --author GitHub 用户名 --repo owner/repo --force）
  iface-bank validate [目录]   完整校验；--json 输出机器可读结果，有错误时退出码为 1
  iface-bank pack [目录]       打包成单个 JSON 文件（-o 输出路径，默认 <目录名>.iface-bank.json）
  iface-bank stats [目录]      题数、难度和模块分布（--json）

目录默认是当前目录。规范：https://face.dogxi.me/llms.txt`

export async function main(argv: string[], templateDir: string): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      json: { type: 'boolean' },
      force: { type: 'boolean' },
      name: { type: 'string' },
      author: { type: 'string' },
      repo: { type: 'string' },
      out: { type: 'string', short: 'o' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  })
  const [command, target = '.'] = positionals

  if (values.version) {
    console.log(VERSION)
    return 0
  }
  if (values.help || !command) {
    console.log(HELP)
    return command || values.help ? 0 : 1
  }

  switch (command) {
    case 'init': {
      const files = initBank({
        dir: target,
        templateDir,
        name: values.name,
        author: values.author,
        repo: values.repo,
        force: values.force,
      })
      console.log(files.map((file) => `  + ${file}`).join('\n'))
      console.log(
        '\n已创建题库模板。接下来：\n  1. 在 questions/ 里写题，改好 iface-bank.json 的 name、description 和 license\n  2. 运行 npx -y iface-bank validate\n  3. 推送到公开 GitHub 仓库，加上 topic iface-bank',
      )
      return 0
    }
    case 'validate': {
      const result = await validateBank(target)
      const json = validationJson(result)
      console.log(values.json ? JSON.stringify(json, null, 2) : validationReport(result))
      return json.ok ? 0 : 1
    }
    case 'pack': {
      const result = await validateBank(target)
      if (!result.bank) {
        console.error(validationReport(result))
        return 1
      }
      const out =
        values.out ?? `${target === '.' ? 'bank' : target.replace(/\/+$/, '')}.iface-bank.json`
      writeFileSync(out, `${JSON.stringify(packBank(result.bank), null, 2)}\n`)
      const skipped = result.issues.filter((issue) => issue.level === 'error').length
      console.log(
        `已写入 ${out}（${result.bank.questionCount} 道题）${skipped > 0 ? `，跳过 ${skipped} 处错误内容` : ''}`,
      )
      return 0
    }
    case 'stats': {
      const result = await validateBank(target)
      if (!result.bank) {
        console.error(validationReport(result))
        return 1
      }
      const stats = bankStats(result.bank)
      console.log(values.json ? JSON.stringify(stats, null, 2) : statsReport(result.bank, stats))
      return 0
    }
    default:
      console.error(`未知命令：${command}\n\n${HELP}`)
      return 1
  }
}
