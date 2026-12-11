// Build the Godforge Chronos (Pantheon boss) page data from our own export
// (E:\GameAssets\Exports\godforge\pantheon\chronos.json, written by _pipeline\godforge\build-chronos.mjs
// from the game's config + the English text in a memory snapshot of the running game).
//
// Writes:
//   src/gf/data/chronos.json      rotation, the five versions' kits, Time Seals, Epoch Targets, caps, rewards
//   public/godforge/chronos/…     ability + strategy icons, backgrounds, key art (WebP)
//
// Key art: the creator drive's Chronos renders (red Strength, green Cunning, blue Wisdom, purple Wrath);
// Valor has none, so it uses the game's own Valor Pantheon background.
//
//   node scripts/sync-gf-chronos.mjs          # dry run
//   node scripts/sync-gf-chronos.mjs --write
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { gameText, realText } from './lib/gf-text.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const GAME = process.env.GF_EXPORT || 'E:\\GameAssets\\Exports\\godforge'
const EXPORT = path.join(GAME, 'pantheon')
const DRIVE = path.join(GAME, 'content creator drive', 'Boss Art')
const WRITE = process.argv.includes('--write')
const PUBLIC_DIR = path.join(ROOT, 'public', 'godforge', 'chronos')
const SRC = path.join(EXPORT, 'chronos.json')
if (!fs.existsSync(SRC)) {
  console.error(`No export at ${SRC}. Run: node E:\\GameAssets\\Exports\\_pipeline\\godforge\\build-chronos.mjs <runDir>`)
  process.exit(1)
}
const ex = JSON.parse(fs.readFileSync(SRC, 'utf8'))

const art = new Map()
const artUrl = (src, name, maxWidth) => {
  if (!src || !fs.existsSync(src)) return null
  art.set(name, [src, path.join(PUBLIC_DIR, name), maxWidth])
  return `/godforge/chronos/${name}`
}
const exportArt = (rel, maxWidth) => rel ? artUrl(path.join(EXPORT, rel), rel.replace(/^art\//, '').replace(/\.png$/i, '.webp'), maxWidth) : null
const DRIVE_ART = { Strength: 'Chronos1.png', Cunning: 'Chronos-2.png', Wisdom: 'Chronos-3.png', Wrath: 'Chronos-4.png' }

// ── Kits: what every version shares vs. what changes per version ───────────────
const skillOf = (a) => ({
  type: a.slot, name: a.name, icon_url: exportArt(a.icon, 128),
  description: gameText(a.description, a.damageParts),
  cooldown: a.cooldown, divinity_cost: a.divinityCost, hits: a.hits,
})
const versions = ex.versions.map((v) => ({
  affinity: v.affinity,
  art_url: DRIVE_ART[v.affinity] ? artUrl(path.join(DRIVE, DRIVE_ART[v.affinity]), `chronos-${v.affinity.toLowerCase()}.webp`, 1600) : null,
  background_url: exportArt(v.background, 1600),
  guide: gameText(v.guide),
  strategies: v.strategies.map((t) => ({ name: t.name, description: realText(gameText(t.description), t.name), icon_url: exportArt(t.icon, 64) })),
  // Time Seal I–IV: how the Cataclysm changes as damage fills the seal
  time_seals: v.timeSeals.map((t) => ({ seal: t.seal, text: gameText(t.text).replace(/^Ultimate Ability\s*/, '') })),
  skills: v.kit.map(skillOf),
}))
const sameEverywhere = (type) => {
  const texts = versions.map((v) => v.skills.find((s) => s.type === type)?.description)
  return texts.every((t) => t === texts[0])
}
const shared = ['Basic', 'Core', 'Ultimate'].filter(sameEverywhere)

// ── Rewards ────────────────────────────────────────────────────────────────────
// Ids the reward previews use that the export doesn't name, identified from the game's cost tables:
// HeroPromotionCostsConfig lists 501–505 against hero ranks 1–5 (the Spirits) and gives 550 as a
// 5,000 EXP item (the Experience Vial; the preview's amount is the EXP it's worth).
// Still unnamed (left off the page): 401–404 (ability upgrade materials, tier order unproven) and 941/942.
const SPIRITS = { 501: 'Common Spirit', 502: 'Uncommon Spirit', 503: 'Rare Spirit', 504: 'Epic Spirit', 505: 'Legendary Spirit' }
const unknown = new Set()
const itemOf = (r) => {
  if (r.kind === 'gear') return { name: `${r.quality} ${r.rarity} Armor`, amount: String(r.amount) }
  if (r.kind === 'type_2' && r.id === 550) return { name: 'Hero EXP', amount: String(r.amount) }
  if (r.kind === 'currency' && SPIRITS[r.id]) return { name: SPIRITS[r.id], amount: String(r.amount) }
  if (r.kind === 'currency' && !/^Currency \d+$/.test(r.name)) return { name: r.name, amount: String(r.amount) }
  unknown.add(`${r.kind} ${r.id}`)
  return null
}
const preview = (list) => {
  // the previews list one line per quality/rarity combination: merge exact repeats
  const seen = new Map()
  for (const it of list.map(itemOf).filter(Boolean)) {
    const k = `${it.name}|${it.amount}`
    if (!seen.has(k)) seen.set(k, it)
  }
  return [...seen.values()]
}
const rewards = {
  personal_tiers: ex.rewards.personalTiers.map((t) => ({ tier: t.tier, damage_needed: t.damageNeeded, items: preview(t.preview) })),
  daily: {
    text: gameText(ex.rewards.dailyParticipation[0]?.label),
    gates: ex.rewards.dailyParticipation.map((d) => ({ members: d.members, items: preview(d.preview) })),
  },
  trial_chests: {
    text: gameText(ex.rewards.trialChests[0]?.label),
    chests: ex.rewards.trialChests.map((c) => ({ chest: c.chest, items: preview(c.preview) })),
  },
}

const out = {
  built_from: ex.builtFrom,
  story: gameText(ex.story),
  // version = order[floor(UTC ms / 86 400 000) % order.length]; resets 00:00 UTC
  rotation: { order: ex.rotation.order, cycle_days: ex.rotation.cycleDays },
  stats: ex.versions[0].stats,
  keeper: {
    name: ex.keeper.name,
    icon_url: exportArt(ex.keeper.icon, 128),
    description: gameText(ex.keeper.description),
    epoch_targets: ex.keeper.epochTargets,
  },
  chronos_break: { name: ex.chronosBreak.name, description: gameText(ex.chronosBreak.description), icon_url: exportArt(ex.chronosBreak.icon, 64) },
  time_seal_jewel: { name: ex.timeSealJewel.name, description: gameText(ex.timeSealJewel.description) },
  shared_skills: shared,
  versions,
  rewards,
}

console.log(`Chronos: ${versions.length} versions (${ex.rotation.order.join(' → ')}), shared skills: ${shared.join(', ') || 'none'}, ${art.size} images`)
console.log(`  ${out.keeper.epoch_targets.length} epoch targets, ${rewards.personal_tiers.length} personal tiers, ${rewards.daily.gates.length} daily gates, ${rewards.trial_chests.chests.length} trial chests`)
if (unknown.size) console.log(`  reward ids left off (no proven name): ${[...unknown].join(', ')}`)
if (!WRITE) { console.log('Dry run. Add --write to apply.'); process.exit(0) }

fs.rmSync(PUBLIC_DIR, { recursive: true, force: true })
for (const [src, dest, maxWidth] of art.values()) {
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  await sharp(src).resize({ width: maxWidth, withoutEnlargement: true }).webp({ quality: 82 }).toFile(dest)
}
// the dungeons index banner
await sharp(path.join(DRIVE, DRIVE_ART.Wisdom)).resize({ width: 1600 }).webp({ quality: 80 }).toFile(path.join(PUBLIC_DIR, 'key-art.webp'))
fs.writeFileSync(path.join(ROOT, 'src/gf/data/chronos.json'), JSON.stringify(out, null, 1) + '\n')
console.log('Wrote src/gf/data/chronos.json and the art.')
