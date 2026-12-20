import { rmSync } from 'node:fs'

// Remove build outputs. Use the Node.js API instead of `rm -rf` so that it
// also works on Windows, where the default script shell has no `rm`.
const targets = ['dist']

for (const target of targets) {
  rmSync(new URL(`../${target}`, import.meta.url), {
    recursive: true,
    force: true
  })
}
