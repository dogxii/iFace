#!/usr/bin/env node
import { fileURLToPath } from 'node:url'
import { CliError } from './commands.ts'
import { main } from './main.ts'

const templateDir = fileURLToPath(new URL('../templates/bank/', import.meta.url))

main(process.argv.slice(2), templateDir)
  .then((code) => {
    process.exitCode = code
  })
  .catch((error: unknown) => {
    console.error(error instanceof CliError || error instanceof TypeError ? error.message : error)
    process.exitCode = 1
  })
