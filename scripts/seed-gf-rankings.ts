/**
 * Draft Godforge rankings (one board per use: PvP and each dungeon)
 * for Quantum to review and save from Site Admin → Godforge → Tier Lists. Nothing here is
 * public: a board shows on the site only once it is saved (src/gf/lib/rankings.ts).
 *
 *   node scripts/seed-gf-rankings.mjs            # preview: tier counts + report path
 *   node scripts/seed-gf-rankings.mjs --write    # writes src/gf/data/rankings-draft.json
 *
 * How a hero is scored, per board:
 *   rarity base (higher rarities scale better) + what the kit brings against that fight
 *   (read from the kit tags in src/gf/lib/kit-tags.ts), then turned into S…F with caps:
 *   Commons and Uncommons top out at C, Rares at A+.
 * The overall board isn't drafted here: it is the average of these boards' tiers, worked out live
 * (averageBoards in src/gf/lib/ranking-categories.ts) from whatever is saved or drafted.
 * Boss mechanics come from src/gf/data/dungeons.json and the export's boss.md files; every
 * boss takes 75% less damage from Acid, Blaze and Bleed, resists turn meter and Divinity
 * cuts (Temporal / Arcane Aegis) and ignores Lock and Charm, and most are immune to disables.
 */
import fs from 'fs'
import path from 'path'
import { getGfKitTags } from '../src/gf/lib/kit-tags'
import { GF_RANK_CATEGORIES, averageBoards } from '../src/gf/lib/ranking-categories'
import { QUANTUM_TIERS } from '../src/qgg/tiers'

const ROOT = process.cwd()
const WRITE = process.argv.includes('--write')
const REPORT = process.env.GF_RANK_REPORT ?? 'E:/GameAssets/Exports/godforge/_review/rankings-draft.md'

type Hero = { id: string; name: string; rarity: string | null; archetype: string | null }
type GameHero = { stats?: { spd?: number }; skills?: { type: string; description?: string | null }[] }

const heroes = (JSON.parse(fs.readFileSync(path.join(ROOT, 'src/gf/data/heroes.json'), 'utf8')) as Hero[]).filter((h) => h.rarity)
const tags = getGfKitTags()

// ── What a kit brings ────────────────────────────────────────────────────────

type Kit = {
  aoe: boolean
  single: boolean
  debuff: Map<string, Set<string>>
  buff: Map<string, Set<string>>
  control: Map<string, Set<string>>
  util: Set<string>
  heal: Set<string>
  spd: number
  ultAttacks: boolean
}

function parse(values: string[] | undefined): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>()
  for (const v of values ?? []) {
    const [name, scopes] = v.split('@')
    const base = name.replace(/ (I{1,3})$/, '')
    const s = m.get(base) ?? new Set<string>()
    for (const x of (scopes ?? '').split(',').filter(Boolean)) s.add(x)
    m.set(base, s)
  }
  return m
}

function kitOf(id: string): Kit {
  const t = tags.get(id) ?? {}
  const file = path.join(ROOT, 'src/gf/data/game/heroes', `${id}.json`)
  const g: GameHero = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  return {
    aoe: (t.damage ?? []).includes('AoE'),
    single: (t.damage ?? []).includes('Single target'),
    debuff: parse(t.debuff),
    buff: parse(t.buff),
    control: parse(t.control),
    util: new Set(t.utility ?? []),
    heal: new Set(t.heal ?? []),
    spd: g.stats?.spd ?? 96,
    ultAttacks: (g.skills ?? []).some((s) => s.type === 'Ultimate' && /\battack/i.test(s.description ?? '')),
  }
}

const has = (m: Map<string, Set<string>>, name: string, scope?: string) => {
  const s = m.get(name)
  return !!s && (!scope || s.has(scope) || s.size === 0)
}
const teamBuff = (k: Kit, name: string) => has(k.buff, name, 'allies')
const anyBuff = (k: Kit, name: string) => has(k.buff, name)
const aoeDebuff = (k: Kit, name: string) => has(k.debuff, name, 'aoe')
const anyDebuff = (k: Kit, name: string) => has(k.debuff, name)
const teamHeal = (k: Kit) => k.heal.has('All allies')
const cleanse = (k: Kit) => k.util.has('Removes ally debuffs')
const blockDebuffs = (k: Kit) => anyBuff(k, 'Block Debuffs')
const steals = (k: Kit) => k.util.has('Steals buffs') || anyDebuff(k, 'Corrupt')
const strips = (k: Kit) => k.util.has('Removes enemy buffs')
const reviveLike = (k: Kit) => k.util.has('Revive') || anyBuff(k, 'Phoenix') || anyBuff(k, 'Immortal')
const teamShield = (k: Kit) => teamBuff(k, 'Shield') || teamBuff(k, 'Barrier')
const disables = (k: Kit, scope?: string) =>
  ['Stun', 'Freeze', 'Sleep', 'Petrify', 'Despair'].filter((d) => has(k.control, d, scope))
const debuffCount = (k: Kit) => [...k.debuff.keys()].filter((d) => !['Acid', 'Blaze', 'Bleed'].includes(d)).length
const teamBuffCount = (k: Kit) => [...k.buff.entries()].filter(([, s]) => s.has('allies')).length

type Rule = [number, string, (k: Kit) => boolean]

// Shared: a hero who hits hard still clears content.
const DAMAGE: Rule[] = [
  [7, 'AoE damage (clears waves)', (k) => k.aoe],
  [2, 'single-target damage', (k) => k.single && !k.aoe],
]

const RULES: Record<string, Rule[]> = {
  pvp: [
    [12, 'turn meter boost for the team', (k) => k.util.has('Turn Meter up')],
    [12, 'turn meter cuts on enemies', (k) => k.util.has('Turn Meter down')],
    [8, 'SPD Up for the team', (k) => teamBuff(k, 'SPD Up')],
    [6, 'AoE SPD Down', (k) => aoeDebuff(k, 'SPD Down')],
    [7, 'extra turns', (k) => k.util.has('Extra Turn')],
    [16, 'AoE disables', (k) => disables(k, 'aoe').length > 0],
    [8, 'single-target disables', (k) => disables(k, 'aoe').length === 0 && disables(k, 'single').length > 0],
    [4, 'Taunt or Confuse', (k) => has(k.control, 'Taunt') || has(k.control, 'Confuse')],
    [5, 'Lock or Charm', (k) => anyDebuff(k, 'Lock Ultimate') || anyDebuff(k, 'Lock Core') || anyDebuff(k, 'Charm')],
    [8, 'AoE damage', (k) => k.aoe],
    [6, 'AoE DEF Down', (k) => aoeDebuff(k, 'DEF Down')],
    [4, 'AoE debuffs', (k) => [...k.debuff.values()].filter((s) => s.has('aoe')).length >= 2],
    [5, 'Block Debuffs', blockDebuffs],
    [5, 'cleanses debuffs', cleanse],
    [6, 'revive or death protection', reviveLike],
    [5, 'buff removal or theft', (k) => strips(k) || steals(k)],
    [3, 'Terrify / Divinity pressure', (k) => anyDebuff(k, 'Terrify')],
    [3, 'Divinity gain', (k) => k.util.has('Divinity gain')],
    [3, 'Max HP or DEF-ignoring damage', (k) => k.util.has('% Max HP damage') || k.util.has('Ignores DEF')],
    [3, 'high base SPD', (k) => k.spd >= 104],
  ],
  'shrine-of-hercules': [
    ...DAMAGE,
    [12, 'cleanses the ACC Down that sets up its turn meter cuts', cleanse],
    [10, 'Block Debuffs', blockDebuffs],
    [8, 'team healing through constant AoE', teamHeal],
    [5, 'team shields', teamShield],
    [8, 'Curse cuts the boss’s 50% self-heal', (k) => anyDebuff(k, 'Curse')],
    [7, 'DEF Down (keeps a debuff on so it gains no Divinity)', (k) => anyDebuff(k, 'DEF Down')],
    [4, 'several debuffs to keep on the boss', (k) => debuffCount(k) >= 2],
    [5, 'AoE to drop the healer/cleanser minions', (k) => k.aoe],
    [5, '% Max HP or DEF-ignoring damage through 50% reduction', (k) => k.util.has('% Max HP damage') || k.util.has('Ignores DEF')],
    [4, 'ACC Up for the team', (k) => teamBuff(k, 'ACC Up')],
    [3, 'turn meter boost', (k) => k.util.has('Turn Meter up')],
  ],
  'guan-yins-lotus-temple': [
    ...DAMAGE,
    [15, 'cleanses debuffs (it detonates and feeds on them)', cleanse],
    [14, 'Block Debuffs', blockDebuffs],
    [4, 'Backfire', (k) => anyBuff(k, 'Backfire')],
    [10, 'team healing', teamHeal],
    [4, 'Mend', (k) => anyBuff(k, 'Mend')],
    [5, 'team shields', teamShield],
    [5, 'AoE to drop the Plague Bearer (sets its turn meter to 0)', (k) => k.aoe],
    [4, 'DEF Down', (k) => anyDebuff(k, 'DEF Down')],
    [4, 'revive or death protection', reviveLike],
  ],
  'forest-glade-of-kitsune': [
    ...DAMAGE,
    [12, 'Divinity gain against its Divinity drain', (k) => k.util.has('Divinity gain')],
    [9, 'cleanses ATK Down / DEF Down', cleanse],
    [9, 'Block Debuffs', blockDebuffs],
    [6, 'ATK Up for the team', (k) => teamBuff(k, 'ATK Up')],
    [4, 'DEF Up for the team', (k) => teamBuff(k, 'DEF Up')],
    [6, 'team healing', teamHeal],
    [5, 'DEF Down on the boss', (k) => anyDebuff(k, 'DEF Down')],
    [5, 'damaging Ultimate (25% bonus damage to her)', (k) => k.ultAttacks],
    [4, 'AoE to drop the Shadow Vanguard (FTH Down III on death)', (k) => k.aoe],
  ],
  annwn: [
    ...DAMAGE,
    [14, 'strips buffs (it only counters while under SPD Up / FTH Up)', strips],
    [12, 'steals buffs', steals],
    [7, 'cleanses FTH Down / SPD Down', cleanse],
    [5, 'Block Debuffs', blockDebuffs],
    [7, '% Max HP damage through its Barrier', (k) => k.util.has('% Max HP damage') || k.util.has('Destroys Max HP')],
    [4, 'ignores DEF', (k) => k.util.has('Ignores DEF')],
    [5, 'DEF Down', (k) => anyDebuff(k, 'DEF Down')],
    [3, 'Acid (double damage to Barriers)', (k) => anyDebuff(k, 'Acid')],
    [4, 'SPD Up or turn meter boost', (k) => teamBuff(k, 'SPD Up') || k.util.has('Turn Meter up')],
    [5, 'team healing', teamHeal],
    [4, 'AoE to drop the minions that buff it', (k) => k.aoe],
  ],
  'hags-hollow': [
    [20, 'AoE damage to keep the Cursed Totems down', (k) => k.aoe],
    [4, 'hits random targets', (k) => !k.aoe && (tagsOf(k).has('Random targets'))],
    [12, 'AoE Blaze (totems take double damage)', (k) => aoeDebuff(k, 'Blaze')],
    [4, 'Blaze', (k) => anyDebuff(k, 'Blaze') && !aoeDebuff(k, 'Blaze')],
    [8, 'Banish / Block Revive on totems', (k) => anyDebuff(k, 'Banish') || anyDebuff(k, 'Block Revive')],
    [10, 'Intercept (stops her turn meter steal)', (k) => anyBuff(k, 'Intercept')],
    [6, 'cleanses Despair', cleanse],
    [5, 'Block Debuffs', blockDebuffs],
    [6, 'team healing', teamHeal],
    [4, 'DEF Down', (k) => aoeDebuff(k, 'DEF Down')],
    [-3, 'its disables bounce to the totems', (k) => disables(k).length > 0 && !k.aoe],
  ],
  'fafnirs-lair': [
    ...DAMAGE,
    [15, 'cleanses Blaze', cleanse],
    [12, 'Block Debuffs', blockDebuffs],
    [4, 'Backfire', (k) => anyBuff(k, 'Backfire')],
    [9, 'team healing through stacking Blaze', teamHeal],
    [3, 'Mend', (k) => anyBuff(k, 'Mend')],
    [4, 'team shields', teamShield],
    [6, 'debuffs (it takes more damage when Exhausted and debuffed)', (k) => debuffCount(k) >= 2],
    [5, 'DEF Down', (k) => anyDebuff(k, 'DEF Down')],
    [5, '% Max HP damage', (k) => k.util.has('% Max HP damage')],
  ],
  'svarogs-hoard': [
    ...DAMAGE,
    [14, 'steals buffs (each steal removes 6 Gluttony)', steals],
    [8, 'strips buffs', strips],
    [12, 'FTH Down (halves the buffs it gives itself)', (k) => anyDebuff(k, 'FTH Down')],
    [6, 'debuffs and disables (each one removes Gluttony)', (k) => debuffCount(k) + disables(k).length >= 2],
    [5, 'DEF Down', (k) => anyDebuff(k, 'DEF Down')],
    [5, 'revive or death protection against Max HP destruction', reviveLike],
    [4, 'team healing', teamHeal],
    [-5, 'team buffs feed its Gluttony', (k) => teamBuffCount(k) >= 3],
  ],
  'workshop-of-ptah': [
    ...DAMAGE,
    [8, 'AoE to drop the minions (each removes 15 Might of Ptah)', (k) => k.aoe],
    [10, 'cleanses Acid', cleanse],
    [8, 'Block Debuffs', blockDebuffs],
    [7, 'burst before Isfet form (% Max HP / ignores DEF)', (k) => k.util.has('% Max HP damage') || k.util.has('Ignores DEF') || k.util.has('Destroys Max HP')],
    [6, 'DEF Down', (k) => anyDebuff(k, 'DEF Down')],
    [5, 'strips the Oracle’s buffs', (k) => strips(k) || steals(k)],
    [5, 'team healing', teamHeal],
    [-8, 'turn meter cuts feed its Divinity', (k) => k.util.has('Turn Meter down')],
    [-5, 'Shields / Barriers draw Aetherburn', teamShield],
  ],
}

const tagCache = new Map<Kit, Set<string>>()
function tagsOf(k: Kit) {
  return tagCache.get(k) ?? new Set<string>()
}

// ── Scores → tiers ───────────────────────────────────────────────────────────

const BASE: Record<string, number> = { Legendary: 58, Epic: 46, Rare: 36, Uncommon: 18, Common: 8 }
const CAP: Record<string, string> = { Common: 'C', Uncommon: 'C', Rare: 'A+' }
const CUTS: [string, number][] = [['S', 88], ['A+', 78], ['A', 67], ['B', 54], ['C', 40], ['D', 26]]

const soften = (b: number) => (b > 36 ? 36 + (b - 36) / 2 : b)

function toTier(score: number, rarity: string): string {
  const raw = CUTS.find(([, min]) => score >= min)?.[0] ?? 'F'
  const cap = CAP[rarity]
  if (cap && QUANTUM_TIERS.indexOf(raw as never) < QUANTUM_TIERS.indexOf(cap as never)) return cap
  return raw
}

const rated = GF_RANK_CATEGORIES.filter((c) => RULES[c.id])
const out: Record<string, Record<string, string>> = {}
const why: Record<string, Record<string, string[]>> = {}
const scores: Record<string, Record<string, number>> = {}

for (const h of heroes) {
  const k = kitOf(h.id)
  tagCache.set(k, new Set(tags.get(h.id)?.damage ?? []))
  for (const c of rated) {
    const hits = RULES[c.id].filter(([, , f]) => f(k))
    const bonus = soften(hits.reduce((n, [p]) => n + p, 0))
    const score = BASE[h.rarity!] + bonus
    ;(scores[c.id] ??= {})[h.id] = score
    ;(out[c.id] ??= {})[h.id] = toTier(score, h.rarity!)
    ;(why[c.id] ??= {})[h.id] = hits.map(([p, label]) => `${p > 0 ? '+' : ''}${p} ${label}`)
  }
}

// Rank order inside each tier: highest score first.
const ordered: Record<string, { id: string; tier: string }[]> = {}
for (const [cat, m] of Object.entries(out)) {
  ordered[cat] = Object.entries(m)
    .sort((a, b) => QUANTUM_TIERS.indexOf(a[1] as never) - QUANTUM_TIERS.indexOf(b[1] as never) || scores[cat][b[0]] - scores[cat][a[0]])
    .map(([id, tier]) => ({ id, tier }))
}

// The overall list, as the site's admin board will open on it while every board is a draft
// (report only: the site works it out live from the saved / drafted boards).
const overall = averageBoards(Object.values(ordered), heroes.map((h) => h.id))
const avgOf = new Map(overall.map((e) => [e.id, e.avg]))

// ── Output ───────────────────────────────────────────────────────────────────

const names = new Map(heroes.map((h) => [h.id, h]))
const view: Record<string, { id: string; tier: string }[]> = { ...ordered, overall }
for (const c of ['overall', ...rated.map((r) => r.id)]) {
  const counts = Object.fromEntries(QUANTUM_TIERS.map((t) => [t, view[c].filter((e) => e.tier === t).length]))
  console.log(c.padEnd(26), JSON.stringify(counts))
}

const lines = [
  '# Godforge rankings: draft for review',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} by scripts/seed-gf-rankings.mjs. Nothing here is public until a board is saved in Site Admin → Godforge → Tier Lists.`,
  '',
  'Scoring: rarity base (Legendary 58, Epic 46, Rare 36, Uncommon 18, Common 8) + kit points for the fight (above 36 they count half). Tiers: S 88, A+ 78, A 67, B 54, C 40, D 26, else F. Commons and Uncommons cap at C, Rares at A+. Overall = each hero’s average tier across the other boards (S 6, A+ 5, A 4, B 3, C 2, D 1, F 0), rounded to the nearest tier.',
  '',
]
for (const c of [{ id: 'overall', label: 'Overall' }, ...rated]) {
  lines.push(`## ${c.label}`, '')
  for (const t of QUANTUM_TIERS) {
    const es = view[c.id].filter((e) => e.tier === t)
    if (!es.length) continue
    lines.push(`### ${t}`, '')
    for (const e of es) {
      const h = names.get(e.id)!
      const w = c.id === 'overall' ? `average ${avgOf.get(e.id)?.toFixed(2)}: ${rated.map((r) => `${r.label} ${out[r.id][e.id]}`).join(', ')}` : why[c.id][e.id].join('; ') || 'nothing specific to this fight'
      lines.push(`- **${h.name}** (${h.rarity} ${h.archetype}): ${w}`)
    }
    lines.push('')
  }
}

fs.mkdirSync(path.dirname(REPORT), { recursive: true })
fs.writeFileSync(REPORT, lines.join('\n'))
console.log(`Report: ${REPORT}`)

if (WRITE) {
  // board → tier → hero ids in rank order, one line per tier. Boards the scorer has no rules
  // for (campaign and the newer dungeons, rated by hand) are carried over from the current file.
  const draftPath = path.join(ROOT, 'src/gf/data/rankings-draft.json')
  const kept: Record<string, Record<string, string[]>> = JSON.parse(fs.readFileSync(draftPath, 'utf8')).boards
  const all: Record<string, { id: string; tier: string }[]> = { ...ordered }
  for (const [cat, tiers] of Object.entries(kept)) all[cat] ??= Object.entries(tiers).flatMap(([tier, ids]) => ids.map((id) => ({ id, tier })))
  const body = Object.entries(all)
    .map(([cat, es]) => {
      const tiers = QUANTUM_TIERS.map((t) => `      ${JSON.stringify(t)}: ${JSON.stringify(es.filter((e) => e.tier === t).map((e) => e.id))}`)
      return `    ${JSON.stringify(cat)}: {\n${tiers.join(',\n')}\n    }`
    })
    .join(',\n')
  const generated = JSON.stringify(new Date().toISOString().slice(0, 10))
  fs.writeFileSync(path.join(ROOT, 'src/gf/data/rankings-draft.json'), `{\n  "generated": ${generated},\n  "boards": {\n${body}\n  }\n}\n`)
  console.log('Wrote src/gf/data/rankings-draft.json')
} else console.log('Preview only. Pass --write to save the draft.')
