// Build the Godforge dungeon pages' data from our own game-file export
// (E:\GameAssets\Exports\godforge\dungeons, written by _pipeline\godforge\build-dungeons.mjs,
// which update.mjs runs). No fan-site data and no hotlinked images.
//
// Writes:
//   src/gf/data/dungeons.json          dungeon list + boss/minion kits (DungeonDetail shape)
//   src/gf/data/dungeon-stages.json    stages, waves, energy cost, rewards with drop chances
//   public/godforge/dungeons/…         key art, ability icons, enemy portraits, reward icons (WebP)
//
// Beta 1 → Beta 2 changes and the "new in Beta 2" flags come from the same export (beta-changes.json, built by
// _pipeline\godforge\build-dungeon-changes.mjs, which compares two builds of our own game files).
//
// Never touched: src/gf/data/dungeon-notes.json (Quantum's: per-dungeon youtube_id) and
// dungeon-recommendations.json (the admin's Dungeon Recs tab).
//
// English text (ability names/descriptions, boss stories, the in-game Boss Guide line) comes from the
// export, which reads it from a memory snapshot of the running game (the game downloads it from its
// server at login and never writes it to disk; see _pipeline\godforge\memory\README.md). Without a
// snapshot the export has null text and the page shows slot, cooldown, Divinity cost and damage only.
//
//   node scripts/sync-gf-dungeons.mjs          # dry run
//   node scripts/sync-gf-dungeons.mjs --write
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { gameText, realText } from './lib/gf-text.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXPORT = path.join(process.env.GF_EXPORT || 'E:\\GameAssets\\Exports\\godforge', 'dungeons')
const WRITE = process.argv.includes('--write')
const PUBLIC_DIR = path.join(ROOT, 'public', 'godforge', 'dungeons')
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '')

// Page order = the game's own Dungeons screen (Beta 2, Quantum's screenshots 2026-12-10: every
// dungeon there is live and public). A dungeon key not in ORDER is skipped until Quantum adds it.
const ORDER = ['shrine-of-hercules', 'forest-glade-of-kitsune', 'guan-yins-lotus-temple', 'annwn',
  'gardens-of-tamoanchan', 'treasury-of-midas', 'fafnirs-lair', 'svarogs-hoard', 'workshop-of-ptah',
  'forge-of-brokkr', 'hags-hollow']
// Released content only (creator-program NDA). A dungeon listed here keeps its page and stages but
// shows "Boss data coming soon" instead of the kit. Empty since Beta 2 (Forge of Brokkr is live).
const KIT_HELD = new Set([])

if (!fs.existsSync(path.join(EXPORT, 'dungeons.json'))) {
  console.error(`No export at ${EXPORT}. Run: node E:\\GameAssets\\Exports\\_pipeline\\godforge\\update.mjs`)
  process.exit(1)
}
const ex = read(path.join(EXPORT, 'dungeons.json'))
const notes = fs.existsSync(path.join(ROOT, 'src/gf/data/dungeon-notes.json')) ? read(path.join(ROOT, 'src/gf/data/dungeon-notes.json')) : {}
const siteHeroes = read(path.join(ROOT, 'src/gf/data/heroes.json'))
const heroByName = new Map(siteHeroes.map((h) => [norm(h.name), h]))

// ── Art: export PNG/JPG → public WebP ──────────────────────────────────────────
const art = new Map() // export rel → [src, dest]
const artUrl = (rel, maxWidth) => {
  if (!rel) return null
  const sub = rel.replace(/^art\//, '').replace(/\.(png|jpe?g)$/i, '.webp')
  const dest = path.join(PUBLIC_DIR, sub)
  art.set(rel, [path.join(EXPORT, rel), dest, maxWidth])
  return `/godforge/dungeons/${sub}`
}

// ── Characters ─────────────────────────────────────────────────────────────────
const charOf = (id) => {
  const c = ex.characters[id]
  if (!c) return { id, name: id.replace(/^CO_Character_/, ''), portrait_url: null, rarity: 'None' }
  if (c.kind === 'hero') {
    const h = heroByName.get(norm(c.name))
    return { id: h?.id ?? id, name: h?.name ?? c.name, portrait_url: h?.portrait ?? h?.fullArt ?? null, rarity: h?.rarity ?? c.rarity ?? 'None' }
  }
  return { id, name: c.name, portrait_url: artUrl(c.portrait, 128), rarity: 'None' }
}

// ── Kits ───────────────────────────────────────────────────────────────────────
// Some passives change with the enemy's own level and the game has one text per step. Players pick a
// stage, not a level, so each step becomes the stages it covers (steps no stage reaches are dropped).
const levelTexts = (a, id, d) => {
  const steps = a.levelDescriptions ?? []
  if (!steps.length) return null
  const levels = d.stages.map((s) => ({ stage: s.stage, level: s.waves.flatMap((w) => w.slots).find((x) => x.character === id)?.level })).filter((s) => s.level != null)
  return steps.map((st, i) => {
    const on = levels.filter((s) => s.level >= st.from && s.level < (steps[i + 1]?.from ?? Infinity)).map((s) => s.stage)
    return on.length ? { from: on[0], to: on[on.length - 1], description: gameText(st.description, a.damageParts) } : null
  }).filter(Boolean)
}
const skillOf = (a, id, d) => ({
  type: a.slot,
  name: a.name ?? null,
  icon_url: artUrl(a.icon, 128),
  description: gameText(a.description, a.damageParts),
  ...(a.levelDescriptions?.length && { by_stage: levelTexts(a, id, d) }),
  cooldown: a.cooldown,
  divinity_cost: a.divinityCost,
  damage: a.damage,
})
const kitOf = (id, d) => {
  const phases = ex.kits[id]?.phases ?? []
  if (phases.length > 1) return { phases: phases.map((p) => ({ label: p.label, skills: p.abilities.map((a) => skillOf(a, id, d)) })) }
  return { skills: (phases[0]?.abilities ?? []).map((a) => skillOf(a, id, d)) }
}

// ── Rewards ────────────────────────────────────────────────────────────────────
const rewardIcons = {}
const rewardKey = (r) => {
  if (r.kind === 'currency') {
    const c = ex.currencies[r.currency]
    rewardIcons[c.key] ??= { name: c.name, icon_url: artUrl(c.icon, 64) }
    return c.key
  }
  if (r.kind === 'account_xp') {
    rewardIcons.account_xp ??= { name: ex.special.account_xp.name, icon_url: artUrl(ex.special.account_xp.icon, 64) }
    return 'account_xp'
  }
  return r.kind // gear, weapon
}
const dropOf = (r) => {
  const type = rewardKey(r)
  if (r.kind === 'gear') {
    return {
      type, chance_pct: r.chancePct,
      gear_detail: {
        sets: r.sets,
        rarities: r.rarities.map((x) => ({ name: x.name, weight_pct: x.pct })),
        qualities: r.qualities.map((x) => ({ name: `Grade ${x.grade}`, weight_pct: x.pct })),
      },
    }
  }
  return { type, ...(r.amount != null && { amount: r.amount }), chance_pct: r.chancePct }
}

// ── Beta 1 → Beta 2 ────────────────────────────────────────────────────────────
// beta-changes.json (_pipeline\godforge\build-dungeon-changes.mjs): which dungeons and bosses are new in
// Beta 2 and what changed on the returning ones. The levels where passives step up become stage numbers.
const betaFile = path.join(EXPORT, 'beta-changes.json')
const beta = fs.existsSync(betaFile) ? read(betaFile).dungeons : {}
const changesOf = (slug) => {
  const c = beta[slug]
  if (!c || c.isNew) return null
  const firstStage = (levels, side) => levels.map((l) => c.stages.find((s) => s[side] && s[side].level >= l)?.stage ?? null)
  return {
    note: c.note,
    stage_count: c.stageCount,
    characters: c.characters.map((x) => ({
      name: x.name,
      stats: x.stats,
      abilities: x.abilities.map(({ name, slot, lines }) => ({ name, slot, lines })),
      steps: x.levelSteps.map((s) => ({ abilities: s.abilities, from: firstStage(s.from, 'beta1'), to: firstStage(s.to, 'beta2') })),
    })).filter((x) => x.stats.length || x.abilities.length || x.steps.length),
    stages: c.stages,
  }
}

// ── Build ──────────────────────────────────────────────────────────────────────
const skipped = []
const list = ex.dungeons
  .filter((d) => ORDER.includes(d.slug) || (skipped.push(d.name), false))
  .sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug))

const dungeons = []
const stagesOut = {}
for (const d of list) {
  const held = KIT_HELD.has(d.slug)
  const boss = d.boss ? charOf(d.boss) : null
  dungeons.push({
    id: d.key,
    name: d.name,
    slug: d.slug,
    type: d.type,
    category: d.category,
    // the game's one-line Boss Guide and the Dungeons screen blurb
    guide: gameText(d.guide),
    blurb: gameText(d.blurb),
    // the game's recommended effects for this boss (the icons on its Boss Guide)
    strategies: (d.strategies ?? []).map((t) => ({ name: t.name, description: realText(gameText(t.description), t.name), icon_url: artUrl(t.icon, 64) })),
    affinity: d.affinity,
    stage_count: d.stages.length,
    // Beta 2: a dungeon that wasn't playable in Beta 1; its boss is 'new' or 'returning' (from the Alpha)
    new_in_beta2: beta[d.slug]?.isNew ? { boss: beta[d.slug].boss } : null,
    changes: changesOf(d.slug),
    youtube_id: notes[d.slug]?.youtube_id ?? null,
    image_url: artUrl(d.keyArt, 1600),
    boss: {
      id: d.boss,
      name: boss?.name ?? 'Unknown',
      portrait_url: boss?.portrait_url ?? null,
      story: realText(gameText(ex.characters[d.boss]?.story)),
      stats: ex.characters[d.boss]?.stats ?? null,
      ...(held ? { skills: [] } : kitOf(d.boss, d)),
      minions: held ? [] : d.minions.map((m) => ({ name: charOf(m).name, ...kitOf(m, d) }))
        .map((m) => ({ name: m.name, skills: m.skills ?? m.phases?.flatMap((p) => p.skills) ?? [] })),
    },
  })

  stagesOut[d.slug] = {
    stages: d.stages.map((s) => {
      const tables = s.loot.filter((t) => !t.missing)
      return {
        id: `${d.key}-${s.stage}`,
        stage_number: s.stage,
        energy_cost: s.energyCost,
        is_boss_stage: s.waves.some((w) => w.isBoss),
        boss: boss ? { id: boss.id, name: boss.name, portrait_url: boss.portrait_url } : null,
        wave_count: s.waves.length,
        waves: s.waves.map((w) => ({
          id: `${d.key}-${s.stage}-${w.wave}`,
          wave_number: w.wave,
          is_boss_wave: w.isBoss,
          name: null,
          slots: w.slots.map((sl) => ({
            position: sl.position,
            enemy_level: sl.level,
            star_rank: sl.stars,
            ascension: sl.ascension,
            awakening: sl.awakening,
            hero: charOf(sl.character),
          })),
        })),
        reward_summary: {
          drops: tables.flatMap((t) => t.drops).filter((r) => r.kind !== 'first_clear_exclusive').map(dropOf),
          guaranteed: tables.flatMap((t) => t.guaranteed).filter((r) => r.kind !== 'first_clear_exclusive')
            .map((r) => ({ type: rewardKey(r), amount: r.amount })),
        },
      }
    }),
    reward_icons: rewardIcons,
  }
}
// every dungeon shares one icon map
for (const k of Object.keys(stagesOut)) stagesOut[k].reward_icons = rewardIcons

const kitCount = dungeons.filter((d) => (d.boss.skills?.length || d.boss.phases?.length)).length
console.log(`${dungeons.length} dungeons (${kitCount} with a boss kit), ${Object.values(stagesOut).reduce((s, x) => s + x.stages.length, 0)} stages, ${art.size} images`)
const textless = dungeons.flatMap((d) => [...(d.boss.skills ?? []), ...(d.boss.phases ?? []).flatMap((p) => p.skills), ...d.boss.minions.flatMap((m) => m.skills)].filter((s) => !s.description && !s.by_stage?.length).map((s) => `${d.name}: ${s.name}`))
if (textless.length) console.log(`No game text: ${textless.join(', ')}`)
if (skipped.length) console.log(`Skipped (not in ORDER, add once released): ${skipped.join(', ')}`)
console.log(`Export built from: ${ex.builtFrom}`)

if (!WRITE) { console.log('Dry run. Add --write to apply.'); process.exit(0) }

fs.rmSync(PUBLIC_DIR, { recursive: true, force: true })
for (const [src, dest, maxWidth] of art.values()) {
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  await sharp(src).resize({ width: maxWidth, withoutEnlargement: true }).webp({ quality: 82 }).toFile(dest)
}
fs.writeFileSync(path.join(ROOT, 'src/gf/data/dungeons.json'), JSON.stringify(dungeons, null, 1) + '\n')
fs.writeFileSync(path.join(ROOT, 'src/gf/data/dungeon-stages.json'), JSON.stringify({ built_from: ex.builtFrom, dungeons: stagesOut }, null, 1) + '\n')
console.log('Wrote dungeons.json, dungeon-stages.json and the art.')
