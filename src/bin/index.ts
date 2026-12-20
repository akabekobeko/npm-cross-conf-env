#!/usr/bin/env node

import crossConfEnv from '../lib/index.js'

try {
  crossConfEnv(process.argv.slice(2))
} catch (error) {
  // e.g. The command or arguments that cannot be executed safely on Windows.
  console.error(
    `cross-conf-env: ${error instanceof Error ? error.message : String(error)}`
  )
  process.exit(1)
}
