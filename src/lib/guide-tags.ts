// Tag vocabulary for guides, one per game, built from the site's own data (champion, legacy, unit,
// faction, boss and mode names) plus a hand-kept list of systems and guide kinds.
//
// Two uses:
//   - suggestTags(game, text): every vocabulary tag the text names. scripts/guide-tags.mjs runs it over
//     the guides to fill in tags, and drafting runs it on new drafts.
//   - tagHref(game, tag): where a tag chip on a guide links (the unit's own page when the tag is a unit,
//     else the game's guide hub filtered to that tag).
//
// Server-only in practice: it imports the full rosters. Tags are lowercase.

import { GUIDE_GAMES, type GuideGame } from './guide-games'
import dcdlHeroes from '../dcdl/data/heros.json'
import dcdlLegacy from '../dcdl/data/legacy.json'
import dcdlSynergies from '../dcdl/data/synergies.json'
import dcdlCombatCycle from '../dcdl/data/combat-cycle.json'
import legacyOwners from '../dcdl/data/legacy-owners.json'
import gfHeroes from '../gf/data/heroes.json'
import gfDungeons from '../gf/data/dungeons.json'
import invRoster from '../inv/data/roster.json'
import invTierLists from '../inv/data/tier-lists.json'
import vhHunters from '../vh/data/hunters.json'

export type TagKind = 'unit' | 'legacy' | 'faction' | 'class' | 'mode' | 'boss' | 'system' | 'kind' | 'spend' | 'game'

export type VocabEntry = {
  tag: string
  kind: TagKind
  /** Phrases that, found in the text as whole words, mean the tag applies. */
  match: string[]
  /** Site page for the tag, when it has one. */
  href?: string
}

const lc = (s: string) => s.toLowerCase().trim()
/** "Batman (Mythic +)" → "Batman"; "Superman (Clark Kent)" keeps its alias in the tag but not in the match. */
const RANK_PAREN = /\s*\((?:mythic\s*\+?|legendary|epic|iconic)\)/gi
const ALL_PAREN = /\s*\([^)]*\)/g

function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)]
}

// ── Hand-kept lists ────────────────────────────────────────────────────────────────────────────────

// Guide kinds and spender levels apply to every game.
const COMMON: VocabEntry[] = [
  { tag: 'f2p', kind: 'spend', match: ['f2p', 'free-to-play', 'free to play', 'non-spender', 'non-spenders', 'non spender'] },
  { tag: 'light spenders', kind: 'spend', match: ['light spender', 'light spenders', 'low spender', 'low spenders', 'dolphin'] },
  { tag: 'whales', kind: 'spend', match: ['whale', 'whales', 'heavy spender', 'heavy spenders'] },
  { tag: 'tier list', kind: 'kind', match: ['tier list', 'tier lists'] },
  { tag: 'beginner', kind: 'kind', match: ['beginner', 'beginners', 'new players', 'new player', 'getting started', 'day one'] },
  { tag: 'team building', kind: 'kind', match: ['team building', 'team comp', 'team comps', 'lineup', 'lineups'] },
  { tag: 'economy', kind: 'kind', match: ['economy', 'resource management'] },
  { tag: 'packs', kind: 'kind', match: ['pack', 'packs', 'bundle', 'bundles', 'value pack'] },
  { tag: 'pvp', kind: 'mode', match: ['pvp', 'arena'] },
  { tag: 'pve', kind: 'mode', match: ['pve'] },
  { tag: 'patch notes', kind: 'kind', match: ['patch notes', 'patch note', 'hotfix'] },
  { tag: 'roadmap', kind: 'kind', match: ['roadmap'] },
  { tag: 'dev feedback', kind: 'kind', match: ['feedback to the devs', 'feedback report', 'feedback reports', 'developer feedback', 'dev feedback'] },
  { tag: 'meta', kind: 'kind', match: ['meta'] },
  { tag: 'power creep', kind: 'kind', match: ['power creep'] },
  { tag: 'summons', kind: 'system', match: ['summon', 'summons', 'pulls', 'pity'] },
]

const DCDL_MODES: [string, string[], string?][] = [
  ['combat cycle', ['combat cycle'], '/games/dc-dark-legion/combat-cycle'],
  ['supreme commander', ['supreme commander'], '/games/dc-dark-legion/supreme-commander'],
  ['battle for gotham', ['battle for gotham'], '/games/dc-dark-legion/ship-combat-guides'],
  ['ultimate battle for gotham', ['ultimate battle for gotham'], '/games/dc-dark-legion/ship-combat-guides'],
  ['metropolis maneuvers', ['metropolis maneuvers', 'maneuvers']],
  ['darkest timeline', ['darkest timeline']],
  ['guardian challenge', ['guardian challenge']],
  ['3v3 strategic challenge', ['3v3', 'strategic challenge']],
  ['training simulator', ['training simulator']],
  ['great krypton rush', ['krypton rush']],
  ['nemesis takedown', ['nemesis takedown', 'nemesis']],
  ['checkmate crisis', ['checkmate crisis']],
  ['defense hq', ['defense hq']],
  ['dark invasions', ['dark invasion', 'dark invasions']],
  ['league duel', ['league duel', 'league duels']],
  ['alliance boss', ['alliance boss', 'league boss']],
  ['anvil', ['anvil']],
  ['world map', ['world map', 'base attacking', 'base attacks']],
]

const DCDL_SYSTEMS: [string, string[], string?][] = [
  ['bleed', ['bleed', 'bleeds', 'rerun', 'reruns'], '/games/dc-dark-legion/event-history'],
  ['mythic ascension', ['ascension', 'ascend', 'ascended', 'mythic+', 'mythic +']],
  ['force talents', ['force talent', 'force talents', 'multiversal force']],
  ['global skills', ['global skill', 'global skills']],
  ['legacy pieces', ['legacy piece', 'legacy pieces'], '/games/dc-dark-legion/legacy-tier-list'],
  ['gear', ['gear']],
  ['transmute', ['transmute', 'transmutes', 'transmuting']],
  ['research', ['research', 'tech research', 'league research']],
  ['hangar', ['hangar', 'afterburner', 'afterburners', 'apokolips', 'motherbox', 'ships']],
  ['base skins', ['base skin', 'base skins'], '/games/dc-dark-legion/base-skins'],
  ['vip', ['vip']],
  ['scarabs', ['scarab', 'scarabs']],
  ['mementos', ['memento', 'mementos']],
  ['intel', ['intel points', 'intel assets', 'intel']],
  ['shards', ['shard', 'shards', 'ac/dc']],
  ['stars', ['5 red', '5★ red', 'red star', 'star up', 'starring']],
  ['tag synergies', ['tag synergy', 'tag synergies', 'synergy', 'synergies']],
  ['events', ['event', 'events', 'themed event']],
  ['codes', ['code', 'codes', 'redeem']],
  ['best teams', ['best team', 'best teams'], '/games/dc-dark-legion/best-teams'],
]

const GF_SYSTEMS: [string, string[]][] = [
  ['dungeons', ['dungeon', 'dungeons']],
  ['duels', ['duel', 'duels']],
  ['forge breach', ['forge breach']],
  ['weapons', ['weapon', 'weapons']],
  ['imprints', ['imprint', 'imprints']],
  ['armor', ['armor', 'armour', 'attune', 'attuned']],
  ['food', ['food']],
  ['ascension', ['ascension', 'ascend']],
  ['awakening', ['awakening', 'awaken']],
  ['divinity', ['divinity']],
  ['beta', ['beta', 'beta test', 'beta 2']],
  ['starter heroes', ['starter', 'starters']],
  ['rares', ['rare', 'rares']],
  ['campaign', ['campaign']],
]

const INV_SYSTEMS: [string, string[]][] = [
  ['titans', ['titan', 'titans']],
  ['clan boss', ['clan boss', 'clan bosses']],
  ['endless battle', ['endless battle']],
  ['trophy room', ['trophy room']],
  ['tolerances', ['tolerance', 'tolerances', 'corruption']],
  ['gearing', ['gear', 'gearing']],
  ['leveling', ['level up', 'leveling', 'levelling']],
  ['chase', ['chase', 'chase event']],
  ['soul signs', ['soul sign', 'soul signs']],
  ['progression', ['progression']],
]

const VH_SYSTEMS: [string, string[]][] = [
  ['hunting grounds', ['hunting grounds']],
  ['playtest', ['playtest', 'play test', 'alpha']],
  ['vows', ['vow', 'vows', 'vowkeeper']],
  ['traits', ['trait', 'traits']],
  ['super awaken', ['super awaken', 'super-awaken', 'super awakening']],
  ['status effects', ['status effect', 'status effects', 'buff', 'debuff']],
  ['starter hunters', ['starter', 'starters']],
  ['roadmap', ['roadmap']],
]

const VH_BOSSES: [string, string[]][] = [
  ['st. hermeida', ['st. hermeida', 'saint hermeida', 'hermeida']],
  ['the prisoner', ['the prisoner', 'prisoner']],
]

const toEntries = (kind: TagKind, rows: [string, string[], string?][]): VocabEntry[] =>
  rows.map(([tag, match, href]) => ({ tag, kind, match, ...(href ? { href } : {}) }))

// ── Per-game vocabulary ────────────────────────────────────────────────────────────────────────────

type Hero = { id: string; name: string; class?: string; ascendsTo?: string }

function dcdlVocab(): VocabEntry[] {
  const out: VocabEntry[] = []
  // Champions: one tag per character, rank stripped ("batman", "superman (clark kent)").
  const byTag = new Map<string, { ids: string[]; match: Set<string> }>()
  for (const h of dcdlHeroes as Hero[]) {
    const tag = lc(h.name.replace(RANK_PAREN, ''))
    const bare = h.name.replace(ALL_PAREN, '').trim()
    const e = byTag.get(tag) ?? { ids: [], match: new Set<string>() }
    e.ids.push(h.id)
    e.match.add(lc(bare))
    if (/^the /i.test(bare)) e.match.add(lc(bare.slice(4)))
    byTag.set(tag, e)
  }
  for (const [tag, { ids, match }] of byTag) {
    // Link the base version; an ascended one only when it's the only page.
    const id = ids.find(i => !/_mythic_plus$/.test(i)) ?? ids[0]
    out.push({ tag, kind: 'unit', match: [...match], href: `/games/dc-dark-legion/heros/${id}` })
  }
  const owners = legacyOwners as Record<string, string>
  for (const l of dcdlLegacy as { id: string; name: string }[]) {
    const owner = owners[l.id]
    out.push({
      tag: lc(l.name),
      kind: 'legacy',
      match: [lc(l.name)],
      href: owner
        ? `/games/dc-dark-legion/heros/${owner}#legacy`
        : `/games/dc-dark-legion/legacy-tier-list?piece=${l.id}`,
    })
  }
  for (const s of dcdlSynergies as { name: string }[]) {
    out.push({ tag: lc(s.name), kind: 'faction', match: [lc(s.name)] })
  }
  for (const c of uniq((dcdlHeroes as Hero[]).map(h => h.class).filter(Boolean) as string[])) {
    out.push({ tag: lc(c), kind: 'class', match: [lc(c), lc(c) + 's'] })
  }
  out.push({ tag: 'physical damage', kind: 'class', match: ['physical damage', 'physical dmg', 'physical attacker'] })
  out.push({ tag: 'spiritual damage', kind: 'class', match: ['spiritual damage', 'spiritual dmg', 'spiritual attacker'] })
  for (const b of dcdlCombatCycle as { id: string; name: string }[]) {
    const bare = b.name.replace(/^the /i, '')
    out.push({ tag: lc(b.name), kind: 'boss', match: uniq([lc(b.name), lc(bare)]), href: `/games/dc-dark-legion/combat-cycle#${b.id}` })
  }
  out.push(...toEntries('mode', DCDL_MODES), ...toEntries('system', DCDL_SYSTEMS))
  out.push({ tag: 'whale or skip', kind: 'kind', match: ['whale or skip'] })
  out.push({ tag: 'champion review', kind: 'kind', match: ['champion review', 'deep dive'] })
  return out
}

function gfVocab(): VocabEntry[] {
  const out: VocabEntry[] = []
  type GfHero = { id: string; name: string; affinity?: string | null; archetype?: string | null; faction?: string | null; allegiance?: string | null }
  for (const h of gfHeroes as GfHero[]) {
    out.push({ tag: lc(h.name), kind: 'unit', match: [lc(h.name)], href: `/games/godforge/heroes/${h.id}` })
  }
  const vals = (k: keyof GfHero) => uniq((gfHeroes as GfHero[]).map(h => h[k]).filter(Boolean) as string[])
  for (const a of vals('affinity')) out.push({ tag: lc(a), kind: 'class', match: [lc(a) + ' affinity', lc(a) + ' heroes'] })
  for (const a of vals('archetype')) out.push({ tag: lc(a), kind: 'class', match: [lc(a), lc(a) + 's'] })
  for (const a of vals('allegiance')) out.push({ tag: lc(a), kind: 'faction', match: [lc(a) + ' allegiance'] })
  for (const f of vals('faction')) out.push({ tag: lc(f), kind: 'faction', match: [lc(f)] })
  type Dungeon = { name: string; slug: string; boss?: { name?: string } }
  for (const d of gfDungeons as Dungeon[]) {
    out.push({ tag: lc(d.name), kind: 'mode', match: [lc(d.name)], href: `/games/godforge/dungeons/${d.slug}` })
    if (d.boss?.name) out.push({ tag: lc(d.boss.name), kind: 'boss', match: uniq([lc(d.boss.name), lc(d.boss.name.replace(/^the /i, ''))]), href: `/games/godforge/dungeons/${d.slug}` })
  }
  out.push(...toEntries('system', GF_SYSTEMS))
  return out
}

function invVocab(): VocabEntry[] {
  const out: VocabEntry[] = []
  type Unit = { slug: string; kind: string; name: string; element?: string | null; class?: string | null; faction?: string | null }
  for (const u of invRoster as Unit[]) {
    out.push({
      tag: lc(u.name),
      kind: 'unit',
      match: [lc(u.name)],
      href: `/games/invokers/${u.kind === 'Titan' ? 'titans' : 'heroes'}/${u.slug}`,
    })
  }
  const vals = (k: keyof Unit) => uniq((invRoster as Unit[]).map(u => u[k]).filter(Boolean) as string[])
  for (const e of vals('element')) out.push({ tag: lc(e), kind: 'class', match: [lc(e) + ' element', lc(e) + ' invokers', lc(e) + ' team'] })
  for (const c of vals('class')) out.push({ tag: lc(c), kind: 'class', match: [lc(c), lc(c) + 's'] })
  for (const f of vals('faction')) out.push({ tag: lc(f), kind: 'faction', match: [lc(f)] })
  for (const b of uniq((invTierLists as { boss: string }[]).map(t => t.boss).filter(b => b !== 'Battle-stats'))) {
    out.push({ tag: lc(b), kind: 'boss', match: [lc(b)] })
  }
  out.push(...toEntries('system', INV_SYSTEMS))
  return out
}

function vhVocab(): VocabEntry[] {
  const out: VocabEntry[] = []
  type Hunter = { id: string; name: string; class?: string[] | string; homeland?: string[] | string; species?: string[] | string }
  const arr = (v: unknown) => (Array.isArray(v) ? v : v ? [v] : []) as string[]
  for (const h of vhHunters as Hunter[]) {
    out.push({ tag: lc(h.name), kind: 'unit', match: [lc(h.name)], href: `/games/void-hunters/hunters/${h.id}` })
  }
  const vals = (k: keyof Hunter) => uniq((vhHunters as Hunter[]).flatMap(h => arr(h[k])))
  for (const c of vals('class')) out.push({ tag: lc(c), kind: 'class', match: [lc(c) + ' hunter', lc(c) + ' hunters', lc(c) + 's'] })
  for (const c of vals('homeland')) out.push({ tag: lc(c), kind: 'faction', match: [lc(c)] })
  out.push(...toEntries('boss', VH_BOSSES), ...toEntries('system', VH_SYSTEMS))
  return out
}

const cache = new Map<GuideGame, VocabEntry[]>()

export function tagVocab(game: GuideGame): VocabEntry[] {
  let v = cache.get(game)
  if (!v) {
    const own = game === 'dcdl' ? dcdlVocab() : game === 'godforge' ? gfVocab() : game === 'invokers' ? invVocab() : vhVocab()
    // A game's own entry wins over a common one with the same tag.
    const seen = new Set(own.map(e => e.tag))
    v = [...own, ...COMMON.filter(e => !seen.has(e.tag))]
    cache.set(game, v)
  }
  return v
}

// ── Matching ───────────────────────────────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Every vocabulary tag the text names. Longer phrases are matched first and their span is used up, so
 * "Superman Death Metal" doesn't also count as "Superman", and "Ultimate Battle for Gotham" doesn't
 * also count as "Battle for Gotham".
 */
export function countTags(game: GuideGame, text: string): Map<string, number> {
  let hay = ' ' + text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ') + ' '
  const phrases = tagVocab(game)
    .flatMap(e => e.match.map(m => ({ m, tag: e.tag })))
    .filter(p => p.m.length >= 3)
    .sort((a, b) => b.m.length - a.m.length)
  const found = new Map<string, number>()
  for (const { m, tag } of phrases) {
    const re = new RegExp(`(^|[^a-z0-9])${esc(m)}(?=$|[^a-z0-9])`, 'g')
    const n = hay.match(re)?.length ?? 0
    if (n) {
      found.set(tag, (found.get(tag) ?? 0) + n)
      hay = hay.replace(re, '$1' + ' '.repeat(m.length))
    }
  }
  return found
}

/**
 * Tags for a guide. Names (units, legacy pieces, factions, bosses, modes) count on one mention in the
 * text; general words (systems, kinds, spend levels) need two mentions, or one in the title/description,
 * so a passing "event" or "gear" doesn't tag the guide.
 */
export function suggestTags(game: GuideGame, text: string, headline = ''): string[] {
  const kinds = new Map(tagVocab(game).map(e => [e.tag, e.kind]))
  const inHead = countTags(game, headline)
  const inBody = countTags(game, text)
  // One mention is enough for these: a boss, mode, legacy piece or faction named once is still what the
  // guide is about. Units need two, since lists and team notes name many champions in passing.
  const once: TagKind[] = ['legacy', 'faction', 'boss', 'mode']
  const out: string[] = []
  for (const [tag, n] of inBody) {
    const k = kinds.get(tag)
    if (inHead.has(tag) || n >= 2 || (k && once.includes(k))) out.push(tag)
  }
  for (const tag of inHead.keys()) if (!out.includes(tag)) out.push(tag)
  // Headline tags first, then by mentions; capped so a long list doesn't turn into a tag cloud.
  return out
    .sort((a, b) => Number(inHead.has(b)) - Number(inHead.has(a)) || (inBody.get(b) ?? 0) - (inBody.get(a) ?? 0))
    .slice(0, MAX_TAGS)
}

/** Most tags a guide carries. */
export const MAX_TAGS = 20

/** The game's own name as a tag, so a guide always carries it. */
export function gameTag(game: GuideGame): string {
  return lc(GUIDE_GAMES.find(g => g.id === game)?.label ?? game).replace(/:/g, '')
}

/** Where a tag chip links: the tag's own page if it has one, else the guide hub filtered to it. */
export function tagHref(game: GuideGame, tag: string): string {
  const e = tagVocab(game).find(v => v.tag === tag)
  if (e?.href) return e.href
  const hub = GUIDE_GAMES.find(g => g.id === game)?.hub ?? '/games/dc-dark-legion/guides'
  return `${hub}?tag=${encodeURIComponent(tag)}`
}
