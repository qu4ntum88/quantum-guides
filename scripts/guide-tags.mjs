// Fill in each guide's tags from the per-game vocabulary in src/lib/guide-tags.ts (every champion,
// legacy piece, unit, faction, boss, mode and system the guide names, plus spend levels and the game).
// Existing tags are kept; new ones are added after them.
//
//   node scripts/guide-tags.mjs                      preview every guide (nothing written)
//   node scripts/guide-tags.mjs --write              write tags on pending drafts
//   node scripts/guide-tags.mjs --write --approved   also on approved guides (tags only: the
//                                                    edited_on trigger watches title/description/body,
//                                                    so this doesn't mark a guide "Updated")
//   node scripts/guide-tags.mjs --id <guide id>      just one guide
//
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const jiti = createJiti(import.meta.url, { alias: { '@/': `${root.replace(/\\/g, '/')}/` } })
const { suggestTags, gameTag, MAX_TAGS } = await jiti.import('../src/lib/guide-tags.ts')
const { parseGuideBody } = await jiti.import('../src/dcdl/lib/guide-blocks.ts')

for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!SB_URL || !SB_KEY) { console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.'); process.exit(1) }
const H = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' }

const args = process.argv.slice(2)
const WRITE = args.includes('--write')
const APPROVED = args.includes('--approved')
const ONE = args.includes('--id') ? args[args.indexOf('--id') + 1] : null

let url = `${SB_URL}/rest/v1/guides?select=id,game,status,title,description,body,tags&order=game,id`
if (ONE) url += `&id=eq.${encodeURIComponent(ONE)}`
const res = await fetch(url, { headers: H })
if (!res.ok) { console.error('Read failed:', res.status, await res.text()); process.exit(1) }
const guides = await res.json()

/** Plain text of a guide body, blocks or Markdown. */
function bodyText(body) {
  const parsed = parseGuideBody(body)
  if (parsed.format === 'blocks') {
    return parsed.blocks
      .map((b) => [b.text, b.caption, ...(b.items ?? [])].filter(Boolean).join(' '))
      .join('\n')
      .replace(/<[^>]+>/g, ' ')
  }
  return String(parsed.markdown ?? body ?? '').replace(/[#*_>`\[\]()!-]/g, ' ')
}

let changed = 0, written = 0, skipped = 0
for (const g of guides) {
  const have = (g.tags ?? []).map((t) => String(t).toLowerCase().trim()).filter(Boolean)
  const want = [...have]
  for (const t of [gameTag(g.game), ...suggestTags(g.game, bodyText(g.body), `${g.title} ${g.description ?? ''}`)]) {
    if (want.length >= Math.max(MAX_TAGS, have.length)) break
    if (!want.includes(t)) want.push(t)
  }
  const added = want.slice(have.length)
  if (!added.length) continue
  changed++
  console.log(`${g.status === 'approved' ? '  ' : 'D '}${g.game.padEnd(11)} ${g.id}\n      + ${added.join(', ')}`)
  if (!WRITE) continue
  if (g.status === 'approved' && !APPROVED) { skipped++; continue }
  const up = await fetch(`${SB_URL}/rest/v1/guides?id=eq.${encodeURIComponent(g.id)}`, {
    method: 'PATCH',
    headers: { ...H, Prefer: 'return=minimal' },
    body: JSON.stringify({ tags: want }),
  })
  if (!up.ok) { console.error(`  write failed for ${g.id}:`, up.status, await up.text()); continue }
  written++
}
console.log(`\n${guides.length} guides, ${changed} would gain tags (D = draft).` +
  (WRITE ? ` Written: ${written}.${skipped ? ` Approved left alone: ${skipped} (add --approved).` : ''}` : ' Preview only: add --write.'))
