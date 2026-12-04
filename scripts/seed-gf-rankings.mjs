// Runs scripts/seed-gf-rankings.ts (TypeScript, so it can reuse the site's kit tagger) through
// jiti with the project's "@/" import alias. See that file for what it does.
//   node scripts/seed-gf-rankings.mjs [--write]
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(root)
const jiti = createJiti(import.meta.url, { alias: { '@/': `${root.replace(/\\/g, '/')}/` } })
await jiti.import('./seed-gf-rankings.ts')
