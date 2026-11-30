/**
 * Builds the `iface-bank` npm package: bundles the CLI (with the app's validator and zod, so
 * it has no runtime dependencies) and copies `templates/bank/` next to it.
 *
 *   bun run build:cli            → packages/iface-bank/dist/cli.js + templates/
 *   cd packages/iface-bank && npm publish
 */
import { chmodSync, cpSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')
const pkg = join(root, 'packages/iface-bank')

rmSync(join(pkg, 'dist'), { recursive: true, force: true })
rmSync(join(pkg, 'templates'), { recursive: true, force: true })

const result = await Bun.build({
  entrypoints: [join(pkg, 'src/cli.ts')],
  outdir: join(pkg, 'dist'),
  target: 'node',
  format: 'esm',
  minify: { syntax: true, whitespace: true },
})
if (!result.success) {
  for (const log of result.logs) console.error(log)
  process.exit(1)
}
chmodSync(join(pkg, 'dist/cli.js'), 0o755)
cpSync(join(root, 'templates/bank'), join(pkg, 'templates/bank'), { recursive: true })

const size = Bun.file(join(pkg, 'dist/cli.js')).size
console.log(`iface-bank: dist/cli.js ${(size / 1024).toFixed(0)} KB, templates/bank copied`)
