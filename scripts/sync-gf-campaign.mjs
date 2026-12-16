// Godforge campaign page data (/games/godforge/campaign) from the game-data export.
//   node scripts/sync-gf-campaign.mjs           preview
//   node scripts/sync-gf-campaign.mjs --write   apply
// Reads <exports>\godforge\campaign\campaign.json (build-campaign.mjs: nodes, stars, waves, loot) and
// campaign-map\ (build-campaign-maps.py: the game's own node positions; rip-campaign-art.py: icons).
// Writes src/gf/data/campaign.json (the atlas + dungeon unlocks, rendered on the server),
// public/godforge/campaign/<realm>.json (one realm's map + node details, fetched when it's opened)
// and WebP art. The realm files are cached by browsers for a week, so each carries its own hash (`v`).
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXPORT = process.env.GF_EXPORT || 'E:\\GameAssets\\Exports\\godforge'
const WRITE = process.argv.includes('--write')
const PUB = path.join(ROOT, 'public/godforge/campaign')
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

const camp = read(path.join(EXPORT, 'campaign/campaign.json'))
const maps = read(path.join(EXPORT, 'campaign-map/maps.json'))
const memory = fs.readdirSync(path.join(EXPORT, '_memory')).sort().reverse().map((d) => path.join(EXPORT, '_memory', d, 'localization-all.json')).find((f) => fs.existsSync(f))
const text = read(memory)
const heroes = read(path.join(ROOT, 'src/gf/data/heroes.json'))
const heroByName = new Map((heroes.heroes ?? heroes).map((h) => [norm(h.name), h]))
const dungeons = read(path.join(ROOT, 'src/gf/data/dungeons.json'))

// Campaign order, as on the in-game atlas
const ORDER = ['Avalon', 'Asgard', 'Vyraj', 'Olympus', 'Aaru', 'Izumo', 'Omeyocan', 'Tian', 'Ekur']
const KIND = { 1: 'adventure', 2: 'heroic', 3: 'dungeon', 10: 'cove', 11: 'horde', 12: 'elite', 20: 'feature', 21: 'trading', 22: 'tavern', 30: 'quest' }
const problems = []

// ── Wording ────────────────────────────────────────────────────────────────────
const coin = Object.fromEntries(ORDER.map((r) => [r, text[`FACTION/${r.toUpperCase()}/CURRENCY`]?.[0] ?? `${r} currency`]))
const wording = (s) => s?.replace(/Realm Currency (\w+)/g, (_, r) => coin[r] ?? `${r} currency`)
const nice = (s) => wording(s)?.replace(/\bOf\b/g, 'of').replace(/\b(Aaru|Asgard|Avalon|Ekur|Izumo|Olympus|Omeyocan|Tian|Vyraj) (Adventure|Heroic) ([A-C])\b/g, '$1 $2 $3')
const featureSlug = (name) => dungeons.find((d) => norm(d.name) === norm(name) || (norm(name) === 'lairoffafnir' && d.slug === 'fafnirs-lair'))?.slug ?? null
const reqText = (r) => {
  if (!r) return null
  const bits = [
    ...(r.clear ?? []).map((x) => `Clear ${nice(x)}`),
    ...(r.complete ?? []).map((x) => `Complete ${x}`),
    ...(r.reputation ? [`Reach ${r.reputation} reputation`] : []),
    ...(r.unlocked ?? []).map((x) => `Unlock ${x.name}`),
  ]
  const known = new Set(['clear', 'complete', 'reputation', 'unlocked'])
  for (const k of Object.keys(r)) if (!known.has(k)) problems.push(`requirement type "${k}" isn't shown`)
  return bits.length ? bits : null
}

// ── Rewards: [text, chance %, detail] rows ─────────────────────────────────────
const n = (x) => x.toLocaleString('en-US')
const pct = (x) => +x.toFixed(2)
const mix = (list) => (list?.length === 1 ? list[0].name : list?.map((x) => `${pct(x.pct)}% ${x.name}`).join(', '))
const label = (r) => {
  const one = (l) => (l?.length === 1 ? l[0].name : null)
  if (r.kind === 'armor') return [[one(r.rarities), r.sets?.join(' / '), r.slots?.length === 1 ? r.slots[0] : 'armor'].filter(Boolean).join(' '), [r.rarities?.length > 1 && mix(r.rarities), r.qualities?.length && `Quality: ${mix(r.qualities)}`].filter(Boolean).join(' · ')]
  if (r.kind === 'weapon') return [r.weapons?.length ? r.weapons.join(' / ') : [one(r.rarities), 'weapon'].filter(Boolean).join(' '), r.rarities?.length > 1 ? mix(r.rarities) : '']
  if (r.kind === 'imprint') return [[one(r.rarities), r.realms?.join(' / '), 'Imprint'].filter(Boolean).join(' '), r.rarities?.length > 1 ? mix(r.rarities) : '']
  if (r.kind === 'jewel') return [[one(r.types), 'Jewel'].filter(Boolean).join(' '), r.types?.length > 1 ? mix(r.types) : '']
  return [nice(r.name), '']
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
function rewardRows(tables) {
  const rows = []
  for (const t of tables ?? []) {
    const rolls = t.rolls > 1 ? `${t.rolls} rolls` : ''
    for (const g of t.guaranteed ?? []) {
      const [l, d] = label(g)
      // winMultiplier: the game raises these by a factor we haven't confirmed, so the amount is marked as the base
      rows.push([`${cap(l)} ×${n(g.amount)}`, null, [g.winMultiplier ? 'base amount' : '', d].filter(Boolean).join(' · ')])
    }
    const grouped = new Map()
    for (const x of t.drops ?? []) {
      const [l, d] = label(x)
      const key = `${l}|${d}`
      const g = grouped.get(key) ?? { l, d, lo: x.amount, hi: x.amount, p: 0 }
      g.lo = Math.min(g.lo, x.amount); g.hi = Math.max(g.hi, x.amount); g.p += x.chancePct
      grouped.set(key, g)
    }
    for (const g of grouped.values()) {
      const coinlike = /stone|steel|ryvenite|knowledge|rub/i.test(g.l)
      const amount = g.lo === g.hi ? (g.hi === 1 && !coinlike ? '' : ` ×${n(g.hi)}`) : ` ×${n(g.lo)} to ${n(g.hi)}`
      rows.push([cap(g.l) + amount, g.p > 99.9 ? null : pct(g.p), [g.d, rolls].filter(Boolean).join(' · ')])
    }
  }
  return rows.map(([a, b, c]) => (c ? [a, b, c] : b != null ? [a, b] : [a]))
}

// ── Nodes ──────────────────────────────────────────────────────────────────────
const usedHeroes = {}
const enemyOf = (e) => {
  const h = heroByName.get(norm(e.name))
  if (!h) problems.push(`no hero page for enemy "${e.name}"`)
  const id = h?.id ?? norm(e.name)
  usedHeroes[id] = { name: h?.name ?? e.name, img: h?.portrait ?? h?.fullArt ?? null, affinity: h?.affinity ?? e.affinity }
  const s = e.baseStats
  // [hero, level, stars, count, hp, atk, def, spd, calculated?, Exalted boss?]
  return [id, e.level, e.stars, 1, s?.hp ?? null, s?.atk ?? null, s?.def ?? null, s?.spd ?? null, s?.pastCap ? 1 : 0, ...(e.type === 'Exalted' ? [1] : [])]
}
const waveOf = (w) => {
  const out = []
  for (const e of w.enemies) {
    const row = enemyOf(e)
    const same = out.find((o) => o[0] === row[0] && o[1] === row[1] && o[2] === row[2])
    if (same) same[3]++; else out.push(row)
  }
  return out
}
const opensOf = (list) => (list ?? []).map((u) => {
  const name = nice(u.name)
  const slug = u.type === 'Feature' ? featureSlug(u.name) : null
  return { type: u.type, name: slug ? dungeons.find((d) => d.slug === slug).name : name, ...(slug && { slug }) }
})
const levelOf = (l) => ({
  name: nice(l.name),
  team: l.teamSize,
  ...(l.energy && { energy: l.energy }),
  ...(l.energyRule === 'FreeProgression' && { firstFree: true }),
  ...(l.requires && { needs: reqText(l.requires) }),
  ...(l.unlocks?.length && { opens: opensOf(l.unlocks) }),
  ...(l.stars?.length && { stars: l.stars.map((s) => ({ text: wording(s.text), rewards: rewardRows(s.rewards) })) }),
  waves: (l.waves ?? []).map(waveOf),
  ...(l.loot?.length && (l.type === 'HordeSpur' ? { waveLoot: l.loot.map((t) => rewardRows([t])) } : { loot: rewardRows(l.loot) })),
  ...(l.hordeBlocks && { blocks: l.hordeBlocks.map((b) => ({ upTo: b.upToWave, energy: b.extraEnergy, needs: reqText(b.requires) })) }),
})

const featureById = new Map(read(path.join(EXPORT, 'tables/FeatureNodes.json')).map((f) => [f.FeatureNodeId, f]))
const art = new Map() // public file → [source, size]
const icon = (name) => { art.set(`nodes/${name.toLowerCase()}.webp`, [path.join(EXPORT, 'campaign-map/art', `ICON_CampaignNode_${name}.png`), 160]); return `/godforge/campaign/nodes/${name.toLowerCase()}.webp` }
for (const k of ['Default', 'Boss', 'Elite', 'Horde', 'Tavern', 'TradingPost', 'Treasure', 'Quest', 'RealmDungeon', 'Adventure', 'Heroic', 'Arena', 'Pantheon', 'Feature']) icon(k)
const featureIcon = (name) => {
  const pick = { "Hag's Hollow": 'HagHollow', 'Lair of Fafnir': 'LairFafnir', "Guan Yin's Lotus Temple": 'GuanYinsLotusTemple', "Svarog's Hoard": 'SvarogHoard', 'Forest Glade of Kitsune': 'ForestGladeKitsune', 'Forge of Brokkr': 'ForgeBrokkr', 'Gardens of Tamoanchan': 'GardensTamoanchan', 'Shrine of Hercules': 'ShrineHercules', 'Treasury of Midas': 'TreasuryMidas', 'Workshop of Ptah': 'WorkshopPtah', Annwn: 'Annwn', Arena: 'Arena', Pantheon: 'Pantheon' }[name]
  return icon(pick ?? 'Feature')
}

const atlas = []
const files = {}
for (const name of ORDER) {
  const r = camp.realms.find((x) => x.name === name)
  for (const k in usedHeroes) delete usedHeroes[k]
  const levels = new Map()
  for (const k of ['spine', 'adventure', 'heroic', 'elites', 'treasureCoves', 'horde', 'realmDungeon']) for (const l of r[k] ?? []) levels.set(l.id, l)
  // Quest nodes carry no id on the map: they're the quests their stage opens, in order
  const quests = new Map(r.realmQuests.map((q) => [q.name, q]))
  const questAt = (s) => quests.get((levels.get(maps[`${name}_Spine`].spine[s.spine].level)?.unlocks ?? []).filter((u) => u.type === 'QuestNode')[s.ord]?.name)
  const nodes = {}
  const add = (id, node) => { nodes[id] = node; return id }
  const mapOf = (key) => {
    const m = maps[key]
    const spine = m.spine.map((p, i) => {
      const l = levels.get(p.level)
      if (!l) { problems.push(`${key}: no level for node ${i + 1}`); return null }
      return { id: add(`${key.split('_').slice(1).join('-').toLowerCase()}-${i + 1}`, { kind: l.waves.some((w) => w.enemies.some((x) => x.type === 'Exalted')) ? 'boss' : 'stage', ...levelOf(l) }), x: p.x, y: p.y }
    }).filter(Boolean)
    return { w: m.w, h: m.h, spine, spurs: [] }
  }
  const main = mapOf(`${name}_Spine`)
  const sideMaps = {}
  const spurId = {}
  let q = 0, e = 0, c = 0
  for (const s of maps[`${name}_Spine`].spurs) {
    const kind = KIND[s.kind]
    let node, id
    if (kind === 'elite' || kind === 'cove' || kind === 'horde') {
      const l = levels.get(s.target)
      if (!l) { problems.push(`${name}: no level for a ${kind} node`); continue }
      id = kind === 'horde' ? 'horde' : `${kind}-${kind === 'elite' ? ++e : ++c}`
      node = { kind, ...levelOf(l) }
    } else if (kind === 'quest') {
      const x = questAt(s)
      if (!x) { problems.push(`${name}: no quest for a quest node`); continue }
      id = `quest-${++q}`
      node = { kind, name: x.name, text: wording(x.description), parts: x.parts.map((p) => [wording(p.text), p.extraRequirement ? wording(p.extraRequirement) : null].filter(Boolean)), rewards: rewardRows([...(x.rewards ?? []), ...x.parts.flatMap((p) => p.rewards ?? [])]) }
    } else if (kind === 'feature') {
      const f = featureById.get(s.target), fname = f?.TitleLocalizationKey$en
      const info = camp.features.find((x) => x.name === fname)
      if (!info) { problems.push(`${name}: unknown feature node`); continue }
      if (fname === 'Future Update') continue
      const slug = featureSlug(fname)
      id = norm(fname)
      node = { kind, name: slug ? dungeons.find((d) => d.slug === slug).name : fname, icon: featureIcon(fname), text: info.description, needs: [...(info.path.length ? [`Clear ${nice(info.path[info.path.length - 1])}`] : []), ...info.alsoClear.map((x) => `Clear ${nice(x)}`)], ...(slug && { slug }), ...(info.lockedStages.length && { gated: info.lockedStages.length }) }
    } else if (kind === 'adventure' || kind === 'heroic') {
      const key = Object.keys(maps).find((k) => maps[k].chapter === s.target)
      const ch = r.chapters.find((x) => norm(x.name) === norm(key ?? ''))
      if (!key || !ch) { problems.push(`${name}: no map for an ${kind} node`); continue }
      id = key.split('_').slice(1).join('-').toLowerCase()
      sideMaps[id] = { ...mapOf(key), name: nice(ch.name) }
      node = { kind, name: nice(ch.name), needs: reqText(ch.requires), map: id }
    } else if (kind === 'dungeon') {
      id = 'dungeon'
      node = {
        kind, name: `${name} Realm Dungeon`, needs: reqText(r.chapters.find((x) => x.type === 'RealmDungeon')?.requires),
        floors: r.realmDungeon.map(levelOf),
        rites: r.rites.map((x) => ({ name: x.name, text: wording(x.text), curse: x.curse ? { name: x.curse.name, text: x.curse.description } : null })),
      }
    } else if (kind === 'tavern') {
      id = 'tavern'
      node = { kind, name: r.tavern.name, text: r.tavern.description, slots: r.tavern.slots.map((x) => x.pool.map((p) => ({ type: p.contract, name: p.name, text: wording(p.text), extra: wording(p.extraRequirement) ?? undefined, needs: reqText(p.requires) ?? undefined, p: p.chancePct, rewards: rewardRows(p.rewards) }))) }
    } else if (kind === 'trading') {
      id = 'trading'
      node = { kind, name: r.tradingPost.name, text: r.tradingPost.description, stock: r.tradingPost.stock.map((x) => ({ rank: x.rank, offers: x.offers.map((o) => ({ name: nice(o.name), price: o.price.map((p) => `${n(p.amount)} ${nice(p.currency)}`).join(' + '), limit: o.limit, resets: o.resets, contents: rewardRows(o.contents) })) })) }
    } else { problems.push(`${name}: node kind ${s.kind} isn't handled`); continue }
    if (nodes[id]) id = `${id}-${s.node.slice(2, 6)}`
    spurId[s.node] = id
    add(id, node)
    main.spurs.push({ id, x: s.x, y: s.y, from: s.parent ? s.parent : main.spine[s.spine]?.id })
  }
  for (const s of main.spurs) if (spurId[s.from]) s.from = spurId[s.from]
  for (const s of main.spurs) if (!nodes[s.from]) problems.push(`${name}: ${s.id} hangs off nothing`)

  const slug = name.toLowerCase()
  const body = JSON.stringify({ name, coin: coin[name], maps: { main, ...sideMaps }, nodes, heroes: { ...usedHeroes } })
  files[`${slug}.json`] = body
  art.set(`realms/${slug}.webp`, [path.join(EXPORT, 'campaign-map/art', `SP_RyvenSaga_${name}_BG.png`), 1200])
  art.set(`realms/${slug}-medallion.webp`, [path.join(EXPORT, 'campaign-map/art', `ICON_${name}_Medallion.png`), 192])
  atlas.push({
    slug, name, coin: coin[name], v: crypto.createHash('sha1').update(body).digest('hex').slice(0, 8),
    stages: main.spine.length, elites: e, coves: c, quests: q,
    adventure: Object.keys(sideMaps).filter((k) => k.startsWith('adventure')).length, heroic: Object.keys(sideMaps).filter((k) => k.startsWith('heroic')).length,
    reputation: r.reputation.filter((x) => x.rank !== 'Max').map((x) => ({ rank: x.rank, points: x.points, tavernSlots: x.tavernSlots })),
    hordeWaves: r.horde[0]?.waves.length ?? 0, floors: r.realmDungeon.length, tavern: r.tavern.name, trading: r.tradingPost.name,
    feats: main.spurs.filter((s) => nodes[s.id].kind === 'feature' && nodes[s.id].slug).map((s) => nodes[s.id].name),
  })
}
const unlocks = camp.features.filter((f) => featureSlug(f.name)).map((f) => {
  const d = dungeons.find((x) => x.slug === featureSlug(f.name))
  return { slug: d.slug, name: d.name, category: d.category, path: f.path.map(nice), realm: f.path[0].split(' ')[0].toLowerCase(), also: f.alsoClear.map(nice), from: f.lockedStages.length ? d.stage_count - f.lockedStages.length + 1 : 1 }
}).sort((a, b) => ORDER.findIndex((r) => r.toLowerCase() === a.realm) - ORDER.findIndex((r) => r.toLowerCase() === b.realm))
for (const d of ['Tree', 'Rocks', 'Boulder']) art.set(`map/${d.toLowerCase()}.webp`, [path.join(EXPORT, 'campaign-map/art', `SP_Greybox_MapDecor_${d}.png`), 160])

const site = JSON.stringify({ realms: atlas, unlocks }, null, 1) + '\n'
for (const p of [...new Set(problems)]) console.log('CHECK:', p)
console.log(atlas.map((r) => `${r.name}: ${r.stages} stages, ${r.quests} quests, ${r.elites} elites, ${r.coves} coves, ${r.adventure + r.heroic} side maps, ${Math.round(files[r.slug + '.json'].length / 1024)} KB`).join('\n'))
console.log(`${unlocks.length} dungeon unlocks, ${art.size} images`)
if (!WRITE) { console.log('Preview only. Add --write to apply.'); process.exit(0) }
fs.writeFileSync(path.join(ROOT, 'src/gf/data/campaign.json'), site)
fs.mkdirSync(PUB, { recursive: true })
for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(PUB, f), b)
for (const [dest, [src, size]] of art) {
  const out = path.join(PUB, dest)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  await sharp(src).resize({ width: size, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out)
}
console.log('Written.')
