// Wording-variety check for guides. The outside review said the guides read as AI-written because
// titles, descriptions and headings repeated the same phrasing. This flags exactly that:
//
//   - phrases of 3+ words shared by many titles ("Whale or Skip:", ": DC: Dark Legion Guide")
//   - descriptions that share a run of 5+ words with another description
//   - headings used by many guides ("Final Thoughts", "Who Should Pull")
//   - guides whose section headings are the same list as another guide's
//
//   node scripts/check-guide-variety.mjs                    all guides (approved + drafts)
//   node scripts/check-guide-variety.mjs --file drafts.json  also new drafts not saved yet, marked NEW
//
// Reports only; it changes nothing. Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
// from .env.local.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const jiti = createJiti(import.meta.url)
const { parseGuideBody, markdownToBlocks } = await jiti.import('../src/dcdl/lib/guide-blocks.ts')

for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!SB_URL || !SB_KEY) { console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.'); process.exit(1) }

const args = process.argv.slice(2)
const FILE = args.includes('--file') ? args[args.indexOf('--file') + 1] : null

const res = await fetch(`${SB_URL}/rest/v1/guides?select=id,game,status,title,description,body`, {
  headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
})
if (!res.ok) { console.error('Read failed:', res.status, await res.text()); process.exit(1) }
const guides = (await res.json()).map((g) => ({ ...g, isNew: false }))

if (FILE) {
  const spec = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  for (const g of spec.guides ?? []) {
    guides.push({ ...g, status: 'NEW', isNew: true, body: JSON.stringify({ format: 'qgg-blocks', version: 1, blocks: g.blocks ?? [] }) })
  }
}

const words = (s) => String(s ?? '').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^a-z0-9'+]+/g, ' ').trim().split(' ').filter(Boolean)
const grams = (ws, n) => { const out = new Set(); for (let i = 0; i + n <= ws.length; i++) out.add(ws.slice(i, i + n).join(' ')); return out }

function headingsOf(body) {
  const p = parseGuideBody(body)
  const blocks = p.format === 'blocks' ? p.blocks : markdownToBlocks(p.markdown ?? '')
  return blocks.filter((b) => b.type === 'heading').map((b) => b.text.replace(/<[^>]+>/g, '').trim())
}

const label = (g) => `${g.isNew ? 'NEW ' : g.status === 'pending' ? 'draft ' : ''}${g.id}`
const show = (title, rows) => { if (rows.length) console.log(`\n${title}\n${rows.map((r) => '  ' + r).join('\n')}`) }
// A shared item only matters for the report if a new draft is in it (when --file is given).
const relevant = (members) => !FILE || members.some((g) => g.isNew)

// 1. Title phrases shared by many titles.
const TITLE_MIN = 4
const titleHits = new Map()
for (const g of guides) {
  const ws = words(g.title)
  for (let n = 3; n <= 5; n++) for (const t of grams(ws, n)) (titleHits.get(t) ?? titleHits.set(t, []).get(t)).push(g)
}
const titleRows = [...titleHits]
  .filter(([, gs]) => gs.length >= TITLE_MIN && relevant(gs))
  .sort((a, b) => b[1].length - a[1].length || b[0].length - a[0].length)
  // Drop a phrase covered by a longer one with the same guides.
  .filter(([t, gs], _, all) => !all.some(([u, hs]) => u !== t && u.includes(t) && hs.length === gs.length))
  .slice(0, 25)
  .map(([t, gs]) => `"${t}" in ${gs.length} titles`)
show(`Title phrases in ${TITLE_MIN}+ titles (vary them):`, titleRows)

// 2. Descriptions sharing 5+ words in a row.
const descRows = []
const descGrams = guides.map((g) => grams(words(g.description), 5))
for (let i = 0; i < guides.length; i++) {
  for (let j = i + 1; j < guides.length; j++) {
    if (FILE && !guides[i].isNew && !guides[j].isNew) continue
    const shared = [...descGrams[i]].filter((x) => descGrams[j].has(x))
    if (shared.length) descRows.push(`${label(guides[i])}  ↔  ${label(guides[j])}: "${shared[0]}${shared.length > 1 ? ` …` : ''}"`)
  }
}
show('Descriptions sharing a 5-word run (rewrite one):', descRows.slice(0, 40))
if (descRows.length > 40) console.log(`  … and ${descRows.length - 40} more`)

// 3. Headings used by many guides.
const HEAD_MIN = 5
const headUse = new Map()
const headLists = guides.map((g) => headingsOf(g.body))
guides.forEach((g, i) => {
  for (const h of new Set(headLists[i].map((x) => x.toLowerCase()))) (headUse.get(h) ?? headUse.set(h, []).get(h)).push(g)
})
const headRows = [...headUse]
  .filter(([, gs]) => gs.length >= HEAD_MIN && relevant(gs))
  .sort((a, b) => b[1].length - a[1].length)
  .map(([h, gs]) => `"${h}" in ${gs.length} guides${FILE ? `: ${gs.filter((g) => g.isNew).map(label).join(', ')}` : ''}`)
show(`Headings in ${HEAD_MIN}+ guides (word them for the guide):`, headRows)

// 4. Same section list as another guide.
const byList = new Map()
guides.forEach((g, i) => {
  if (headLists[i].length < 3) return
  const key = headLists[i].map((h) => h.toLowerCase()).join(' | ')
  ;(byList.get(key) ?? byList.set(key, []).get(key)).push(g)
})
const listRows = [...byList].filter(([, gs]) => gs.length > 1 && relevant(gs)).map(([k, gs]) => `${gs.length} guides: ${gs.map(label).join(', ')}\n      [${k}]`)
show('Guides with the same section headings (reshape one):', listRows)

const n = titleRows.length + descRows.length + headRows.length + listRows.length
console.log(`\n${guides.length} guides checked${FILE ? ` (${guides.filter((g) => g.isNew).length} new)` : ''}. ${n ? `${n} findings.` : 'Nothing repeated.'}`)
