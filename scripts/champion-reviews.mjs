/**
 * Champion reviews: turn Quantum's "Whale or Skip" videos into two things.
 *
 *   1. a SHORT take on the champion page (heros.json `quantumsTake`), and
 *   2. a LONG review guide (a pending DCDL guide) with images, linked from the take
 *      once Quantum approves it (heros.json `reviewGuide`; the page shows
 *      "Read my full … review" only for approved guides).
 *
 * Each review is a spec file written from the video transcript, in
 * E:\GameAssets\Exports\dcdl\_manual\reviews\<champion id>.md (see the README there):
 *
 *   ---
 *   champion: beast_boy            # heros.json id
 *   title: "Beast Boy Whale or Skip: …"
 *   description: "One sentence for the card and search results."
 *   verdict: Whale                 # Whale | Skip | Whale for some, skip for others …
 *   date: 2026-08-27               # optional; default = first release date in event-history.json + 7 days
 *   legacy: teen_titans_utility_belt   # optional; the piece whose art goes in the Legacy section
 *   team: [nightwing, beast_boy, …]    # optional; headshot strip in the Teams section
 *   take: |
 *     The short take (2–4 short paragraphs, TakeBody syntax).
 *   ---
 *   Intro paragraph(s)…
 *   ## Ultimate: Tyrant's Roar      ← a heading that names a kit skill gets that skill's banner
 *   ## Legacy Pieces                ← gets the legacy art
 *   ## Teams                        ← gets the team strip
 *   ## Whale or Skip?
 *
 * Body syntax: ## / ### headings, blank-line paragraphs, "- " lists, **bold**, [text](url).
 *
 *   node scripts/champion-reviews.mjs <spec.md …>            # build + validate (writes nothing live)
 *   node scripts/champion-reviews.mjs <spec.md …> --write    # upload images, save pending guides, update heros.json
 *
 * Guides are saved through `scripts/patch-day.mjs draft` (pending, author Quantum, NDA + format checks).
 * Never publishes. Re-running for a champion whose guide already exists only refreshes the take.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const WRITE = args.includes('--write')
const specs = args.filter((a) => !a.startsWith('--'))
if (!specs.length) { console.error('usage: node scripts/champion-reviews.mjs <spec.md …> [--write]'); process.exit(1) }

const REVIEWS = process.env.REVIEWS_DIR || 'E:\\GameAssets\\Exports\\dcdl\\_manual\\reviews'
const IMG_OUT = path.join(REVIEWS, '_images')
const D = '/games/dc-dark-legion'
const today = new Date().toISOString().slice(0, 10)

const herosPath = path.join(root, 'src/dcdl/data/heros.json')
const heros = JSON.parse(fs.readFileSync(herosPath, 'utf8'))
const legacy = JSON.parse(fs.readFileSync(path.join(root, 'src/dcdl/data/legacy.json'), 'utf8'))
const history = JSON.parse(fs.readFileSync(path.join(root, 'src/dcdl/data/event-history.json'), 'utf8'))
const H = new Map(heros.map((h) => [h.id, h]))

const pub = (p) => (p ? path.join(root, 'public', p.replace(/^\.\//, '')) : null)
const heroImg = (p, dir) => (p ? pub(`dcdl/heros/${p.replace(/^\.\/[^/]+\//, `${dir}/`)}`) : null)
const shortName = (n) => n.replace(/\s*\((Mythic \+|Mythic|Legendary|Iconic)\)\s*/g, ' ').replace(/\s+/g, ' ').trim()
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')

const FIRST = ['revealed', 'tracker', 'event-debut', 'standard', 'vip', 'ascension', 'upgrade']
function releaseDate(id) {
  const c = history.champions.find((x) => x.id === id)
  return c?.facts.filter((f) => FIRST.includes(f.type)).map((f) => f.date).sort()[0] ?? null
}
const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)

// ── images ──────────────────────────────────────────────────────────────────
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif"
async function skillBanner(file, iconPath, label, name) {
  const W = 1200, Hh = 200
  const icon = iconPath && fs.existsSync(iconPath) ? await sharp(iconPath).resize(150, 150, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer() : null
  const svg = `<svg width="${W}" height="${Hh}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#2a1650"/><stop offset="0.6" stop-color="#160d29"/><stop offset="1" stop-color="#0d0a16"/></linearGradient></defs>
    <rect width="${W}" height="${Hh}" fill="url(#g)"/>
    <rect x="0" y="${Hh - 4}" width="${W}" height="4" fill="#CCA453"/>
    <circle cx="105" cy="${Hh / 2}" r="82" fill="#0b0814" stroke="#CCA453" stroke-width="3"/>
    <text x="215" y="82" font-family="${FONT}" font-size="26" font-weight="700" letter-spacing="4" fill="#CCA453">${esc(label.toUpperCase())}</text>
    <text x="215" y="135" font-family="${FONT}" font-size="50" font-weight="800" fill="#ffffff">${esc(name)}</text>
  </svg>`
  const layers = icon ? [{ input: icon, left: 30, top: Math.round((Hh - 150) / 2) }] : []
  await sharp(Buffer.from(svg)).composite(layers).png().toFile(file)
}
async function teamStrip(file, ids) {
  const card = 210, gap = 18, pad = 30, Hh = 330
  const W = pad * 2 + ids.length * card + (ids.length - 1) * gap
  const parts = []
  let svgText = ''
  for (const [i, id] of ids.entries()) {
    const h = H.get(id)
    const x = pad + i * (card + gap)
    const src = heroImg(h?.imageHeadshot, 'headshot_images')
    if (src && fs.existsSync(src)) parts.push({ input: await sharp(src).resize(card, 250, { fit: 'cover', position: 'top' }).png().toBuffer(), left: x, top: pad })
    svgText += `<rect x="${x}" y="${pad}" width="${card}" height="250" rx="10" fill="none" stroke="#CCA453" stroke-opacity="0.6" stroke-width="2"/>`
    svgText += `<text x="${x + card / 2}" y="${pad + 285}" text-anchor="middle" font-family="${FONT}" font-size="21" font-weight="700" fill="#ffffff">${esc(shortName(h?.name ?? id)).slice(0, 22)}</text>`
  }
  const base = `<svg width="${W}" height="${Hh + 10}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241443"/><stop offset="1" stop-color="#0d0a16"/></linearGradient></defs>
    <rect width="${W}" height="${Hh + 10}" fill="url(#g)"/>${'{{CARDS}}'}</svg>`
  const bg = await sharp(Buffer.from(base.replace('{{CARDS}}', ''))).composite(parts).png().toBuffer()
  const overlay = Buffer.from(`<svg width="${W}" height="${Hh + 10}" xmlns="http://www.w3.org/2000/svg">${svgText}</svg>`)
  await sharp(bg).composite([{ input: overlay, left: 0, top: 0 }]).png().toFile(file)
}

// Title card (cover + top of the article): the full art on the right, name and verdict on the left.
async function heroCard(file, artPath, name, verdict, meta) {
  const W = 1200, Hh = 630
  const art = await sharp(artPath).resize({ height: Hh, width: Math.round(W * 0.6), fit: 'inside' }).png().toBuffer()
  const am = await sharp(art).metadata()
  const left = Math.min(W - am.width, Math.max(Math.round(W * 0.42), W - am.width - 40))
  const vcol = /skip/i.test(verdict) && !/whale/i.test(verdict) ? '#e0566b' : '#CCA453'
  const words = name.split(' ')
  const lines = []
  for (const w of words) { const l = lines.at(-1); if (l && (l + ' ' + w).length <= 14) lines[lines.length - 1] = l + ' ' + w; else lines.push(w) }
  const size = lines.length > 2 ? 64 : 80
  const bg = `<svg width="${W}" height="${Hh}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="r" cx="0.72" cy="0.45" r="0.7"><stop offset="0" stop-color="#4a2a86"/><stop offset="1" stop-color="#0d0a16"/></radialGradient></defs>
    <rect width="${W}" height="${Hh}" fill="url(#r)"/></svg>`
  const fade = `<svg width="${W}" height="${Hh}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="f" x1="0" x2="1"><stop offset="0.3" stop-color="#0d0a16" stop-opacity="0.95"/><stop offset="0.62" stop-color="#0d0a16" stop-opacity="0"/></linearGradient></defs>
    <rect width="${W}" height="${Hh}" fill="url(#f)"/>
    <rect x="0" y="${Hh - 6}" width="${W}" height="6" fill="#CCA453"/>
    <text x="70" y="150" font-family="${FONT}" font-size="28" font-weight="700" letter-spacing="6" fill="#CCA453">WHALE OR SKIP</text>
    ${lines.map((l, i) => `<text x="66" y="${235 + i * (size + 8)}" font-family="${FONT}" font-size="${size}" font-weight="800" fill="#ffffff">${esc(l)}</text>`).join('')}
    <rect x="70" y="${250 + lines.length * (size + 8)}" width="${Math.max(170, verdict.length * 24 + 50)}" height="64" rx="8" fill="${vcol}"/>
    <text x="${70 + 25}" y="${294 + lines.length * (size + 8)}" font-family="${FONT}" font-size="34" font-weight="800" fill="#140d24">${esc(verdict.toUpperCase())}</text>
    <text x="70" y="${Hh - 60}" font-family="${FONT}" font-size="24" font-weight="600" fill="#bdb3d6">${esc(meta)}</text>
  </svg>`
  await sharp(Buffer.from(bg)).composite([{ input: art, left, top: 0 }, { input: Buffer.from(fade), left: 0, top: 0 }]).png().toFile(file)
}

// Storage keys carry a short content hash: the CDN caches a key for a day, so a replaced
// image under the same name would keep showing the old one.
function upload(file, key) {
  const hash = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8)
  key = key.replace(/\.webp$/, `-${hash}.webp`)
  const out = execFileSync(process.execPath, [path.join(root, 'scripts/patch-day.mjs'), 'upload', file, key], { encoding: 'utf8' })
  return out.trim().split('\n').pop().trim()
}

// ── markdown body → guide blocks ────────────────────────────────────────────
const inline = (t) => esc(t)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, url) => `<a href="${url.replace(/&amp;/g, '&')}">${txt}</a>`)
function parseBody(md) {
  const blocks = []
  let para = [], list = []
  const flushP = () => { if (para.length) blocks.push({ type: 'paragraph', rich: true, text: inline(para.join(' ')) }); para = [] }
  const flushL = () => { if (list.length) blocks.push({ type: 'list', items: list }); list = [] }
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) { flushP(); flushL(); continue }
    let m
    if ((m = line.match(/^(#{2,3})\s+(.*)$/))) { flushP(); flushL(); blocks.push({ type: m[1] === '##' ? 'heading' : 'subheading', text: m[2].trim() }); continue }
    if ((m = line.match(/^[-*]\s+(.*)$/))) { flushP(); list.push(m[1].replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')); continue }
    flushL(); para.push(line)
  }
  flushP(); flushL()
  return blocks
}

// ── build ────────────────────────────────────────────────────────────────────
const drafts = { guides: [], history: [] }
const takes = []
const existing = new Set()
for (const specPath of specs) {
  const { data: fm, content } = matter(fs.readFileSync(specPath, 'utf8'))
  const hero = H.get(fm.champion)
  if (!hero) { console.error(`! ${specPath}: unknown champion "${fm.champion}"`); process.exitCode = 1; continue }
  const name = shortName(hero.name)
  // Default id drops any "(Jaime Reyes)"-style suffix; set "id:" in the spec where two champions share a base name.
  const id = fm.id || `${name.replace(/\s*\([^)]*\)/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-whale-or-skip`
  let date = fm.date ? String(fm.date instanceof Date ? fm.date.toISOString().slice(0, 10) : fm.date) : null
  if (!date) {
    const rel = releaseDate(fm.champion)
    if (!rel) { console.error(`! ${id}: no release date in event-history.json; set "date:" in the spec`); process.exitCode = 1; continue }
    date = addDays(rel, 7)
  }
  if (date > today) date = today

  const imgDir = path.join(IMG_OUT, fm.champion)
  fs.mkdirSync(imgDir, { recursive: true })
  const images = [] // [local file, storage key, placeholder]
  const keyBase = `guides/dcdl/${id}`

  // cover: the champion's full art
  // Title card art: the full art, or the headshot when a champion has no full art file.
  const fullPath = heroImg(hero.imageFull, 'full_images')
  const full = fullPath && fs.existsSync(fullPath) ? fullPath : heroImg(hero.imageHeadshot, 'headshot_images')
  const cardMeta = [hero.class, hero.damageType ? `${hero.damageType} DMG` : null, hero.tier ? `${hero.tier} tier` : null].filter(Boolean).join('  ·  ')
  if (full && fs.existsSync(full)) {
    const card = path.join(imgDir, 'cover.png')
    await heroCard(card, full, name, String(fm.verdict || 'Review'), cardMeta)
    images.push([card, `${keyBase}/cover.webp`, 'COVER'])
  }

  // a banner for every kit skill the body has a heading for
  const kit = [
    hero.ultimate && { ...hero.ultimate, label: 'Ultimate' },
    ...(hero.skills ?? []).map((s) => ({ ...s, label: 'Skill' })),
    hero.globalSkill && { ...hero.globalSkill, label: 'Global Skill' },
  ].filter((k) => k?.name)
  const blocks = parseBody(content)
  const out = []
  let introDone = false
  for (const b of blocks) {
    if (!introDone && b.type !== 'paragraph') {
      introDone = true
      out.push({ type: 'image', url: 'COVER', caption: '' }) // the title card already shows name, verdict, class and tier
    }
    out.push(b)
    if (b.type !== 'heading' && b.type !== 'subheading') continue
    const k = kit.find((s) => norm(b.text).includes(norm(s.name)))
    if (k) {
      const slug = norm(k.name)
      const file = path.join(imgDir, `${slug}.png`)
      await skillBanner(file, heroImg(k.image, k.label === 'Global Skill' ? 'globalskill_images' : 'skill_images'), k.label, k.name)
      images.push([file, `${keyBase}/${slug}.webp`, `SKILL_${slug}`])
      out.push({ type: 'image', url: `SKILL_${slug}`, caption: '' })
    } else if (/legacy/i.test(b.text)) {
      const lp = legacy.find((l) => l.id === (fm.legacy || hero.recommendedLegacyPieces?.[0]))
      const gd = lp && path.join(root, 'src/dcdl/data/game/legacy', `${lp.id}.json`)
      const art = gd && fs.existsSync(gd) ? JSON.parse(fs.readFileSync(gd, 'utf8')).art : null
      if (art) out.push({ type: 'image', url: art, caption: lp.name })
    } else if (/^teams?\b|best team|lineup/i.test(b.text) && Array.isArray(fm.team) && fm.team.length) {
      const ids = fm.team.filter((t) => H.has(t)).slice(0, 5)
      const file = path.join(imgDir, 'team.png')
      await teamStrip(file, ids)
      images.push([file, `${keyBase}/team.webp`, 'TEAM'])
      out.push({ type: 'image', url: 'TEAM', caption: ids.map((t) => shortName(H.get(t).name)).join(' · ') })
    }
  }
  if (!introDone) out.push({ type: 'image', url: 'COVER', caption: '' })
  out.push({ type: 'heading', text: 'Final Thoughts' }, {
    type: 'paragraph', rich: true,
    text: `${esc(name)}'s full kit, stats and legacy pieces are on <a href="${D}/heros/${fm.champion}">${esc(name)}'s champion page</a>, and you can see where ${esc(name)} ranks on the <a href="${D}/champion-tier-list">champion tier list</a>.`,
  })

  drafts.guides.push({
    id, game: 'dcdl', pub_date: date, title: fm.title, description: fm.description,
    tags: ['whale or skip', 'champion review', name.toLowerCase()],
    cover_image: 'COVER', transcript: path.basename(fm.transcript || specPath), blocks: out, _images: images,
  })
  // link: false (rework/update specs) saves the guide but leaves the champion's take and link alone
  if (fm.link !== false) takes.push({ champion: fm.champion, take: String(fm.take || '').trim(), guide: id })
  console.log(`${id}  ${date}  ${out.length} blocks, ${images.length} images${fm.take ? '' : '  ! no take'}`)
}
if (process.exitCode) process.exit(process.exitCode)

// Uploads happen only with --write; a preview validates with placeholder URLs swapped for site paths.
for (const g of drafts.guides) {
  const map = {}
  for (const [file, key, ph] of g._images) map[ph] = WRITE ? upload(file, key) : '/images/site/Q GOLD ICON.png'
  const fix = (u) => map[u] ?? u
  g.cover_image = fix(g.cover_image)
  g.blocks = g.blocks.map((b) => (b.type === 'image' ? { ...b, url: fix(b.url) } : b))
  delete g._images
}
const draftsFile = path.join(REVIEWS, '_drafts.json')
fs.writeFileSync(draftsFile, JSON.stringify(drafts, null, 2))

const dargs = [path.join(root, 'scripts/patch-day.mjs'), 'draft', draftsFile]
// Guides that already exist (approved or pending) are left alone; only their take is refreshed.
const { createClient } = await import('@supabase/supabase-js')
const env = Object.fromEntries(fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]))
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const { data: have } = await sb.from('guides').select('id').in('id', drafts.guides.map((g) => g.id))
for (const r of have ?? []) existing.add(r.id)
if (existing.size) {
  drafts.guides = drafts.guides.filter((g) => !existing.has(g.id))
  fs.writeFileSync(draftsFile, JSON.stringify(drafts, null, 2))
  console.log(`already saved (take refresh only): ${[...existing].join(', ')}`)
}
if (drafts.guides.length) {
  try {
    console.log(execFileSync(process.execPath, WRITE ? [...dargs, '--write'] : dargs, { encoding: 'utf8' }))
  } catch (e) {
    console.error(e.stdout || e.message)
    process.exit(1)
  }
}

if (WRITE) {
  for (const t of takes) {
    const h = heros.find((x) => x.id === t.champion)
    if (t.take) h.quantumsTake = t.take
    h.reviewGuide = t.guide
  }
  fs.writeFileSync(herosPath, JSON.stringify(heros, null, 2) + '\n')
  console.log(`heros.json: ${takes.length} take(s) updated and linked to their review guide`)
} else {
  console.log('\nPreview only. Re-run with --write to upload images, save the guides as pending drafts and update heros.json.')
}
