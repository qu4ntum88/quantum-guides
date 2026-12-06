/**
 * Maintains `src/dcdl/data/champion-updated.json`: champion id → the date (YYYY-MM-DD) its
 * data last changed, shown as "Last updated" on each champion page.
 *
 * A champion counts as changed when its entry in heros.json differs (any field: kit, take,
 * tier, …; array order doesn't matter) or its game-data file
 * src/dcdl/data/game/champions/<id>.json changed. Image paths are ignored, so moving or
 * re-encoding art (the 2026-11-09 WebP switch) doesn't count as an update.
 * data-updated.json can't do this: it dates the whole heros.json, which changes with every commit.
 *
 *   node scripts/stamp-champion-dates.mjs
 *     Compare the STAGED files with HEAD and stamp today on every champion that changed.
 *     Run by the pre-commit hook (scripts/hooks/pre-commit-pull-tiers.mjs).
 *
 *   node scripts/stamp-champion-dates.mjs --seed
 *     Rebuild every entry from git history (the last commit that changed each champion).
 *     Stamps written since by the hook are kept when they are newer.
 *
 * Exits 0 on every path: it must never block a commit.
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const HEROS = 'src/dcdl/data/heros.json'
const GAME_DIR = 'src/dcdl/data/game/champions'
const OUT = path.join(root, 'src/dcdl/data/champion-updated.json')

const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
const show = (spec) => { try { return execFileSync('git', ['show', spec], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }) } catch { return null } }

/** Stable JSON: object keys sorted, so key order never reads as a change. */
function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`
  if (typeof v === 'string' && ASSET.test(v)) return '"<asset>"'
  return JSON.stringify(v)
}
const ASSET = /\.(png|webp|jpe?g|gif|svg)(\?.*)?$/i

function byId(text) {
  const out = new Map()
  if (!text) return out
  try { for (const h of JSON.parse(text)) if (h?.id) out.set(h.id, canon(h)) } catch { /* unreadable → nothing */ }
  return out
}

function fileChanged(before, after) {
  if (after == null) return false
  try { return before == null || canon(JSON.parse(before)) !== canon(JSON.parse(after)) } catch { return true }
}

function changedIds(before, after) {
  const ids = new Set()
  for (const [id, v] of after) if (before.get(id) !== v) ids.add(id)
  return ids
}

const read = () => { try { return JSON.parse(fs.readFileSync(OUT, 'utf8')) } catch { return {} } }
const write = (m) => fs.writeFileSync(OUT, `${JSON.stringify(Object.fromEntries(Object.entries(m).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`)

try {
  const stamp = read()
  let changed = false
  const set = (id, date) => { if (!stamp[id] || stamp[id] < date) { stamp[id] = date; changed = true } }

  if (process.argv.includes('--seed')) {
    // Oldest first, so each champion ends on the last commit that changed it.
    const commits = git(['log', '--reverse', '--format=%H %cs', '--', HEROS, GAME_DIR]).trim().split('\n').filter(Boolean)
    for (const line of commits) {
      const [sha, date] = line.split(' ')
      const files = git(['show', '--name-only', '--format=', sha]).split('\n').map((s) => s.trim())
      if (files.includes(HEROS)) {
        for (const id of changedIds(byId(show(`${sha}~1:${HEROS}`)), byId(show(`${sha}:${HEROS}`)))) set(id, date)
      }
      for (const f of files) {
        const m = f.match(/^src\/dcdl\/data\/game\/champions\/(.+)\.json$/)
        if (m && fileChanged(show(`${sha}~1:${f}`), show(`${sha}:${f}`))) set(m[1], date)
      }
    }
  } else {
    const today = new Date().toISOString().slice(0, 10)
    const staged = git(['diff', '--cached', '--name-only', '--', HEROS, GAME_DIR]).split('\n').map((s) => s.trim()).filter(Boolean)
    if (staged.includes(HEROS)) {
      for (const id of changedIds(byId(show(`HEAD:${HEROS}`)), byId(show(`:${HEROS}`)))) set(id, today)
    }
    for (const f of staged) {
      const m = f.match(/^src\/dcdl\/data\/game\/champions\/(.+)\.json$/)
      if (m && fileChanged(show(`HEAD:${f}`), show(`:${f}`))) set(m[1], today)
    }
  }

  if (changed) write(stamp)
} catch {
  // best-effort
}
process.exit(0)
