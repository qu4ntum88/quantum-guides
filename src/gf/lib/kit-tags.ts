import fs from 'fs'
import path from 'path'
import { DAMAGE, HEAL, KitTagger, baseEffectName, type KitScope, type KitTags } from '@/src/qgg/kit-filters'

// Godforge kit tags for the tier list filters (src/qgg/kit-filters.ts). Built at build time from
// each hero's page file (src/gf/data/game/heroes/<slug>.json, written by sync-godforge.mjs):
//  - status effects come from each skill's structured `effects` list (name + who it targets);
//  - damage targeting, heals and utility are read from the skill text, which the export words
//    very consistently ("Attack 1 enemy", "Attack all enemies", "heal … all allies").
// Imprints are left out (they go on other heroes); Leader Bonuses are dungeon stat bonuses.

type Effect = { effect_name: string; target: string }
type Skill = { type: string; description?: string | null; damage_formula?: string[]; effects?: Effect[] }
type StatusEffect = { name: string; category: 'buff' | 'debuff' | 'disable'; image: string }

const DATA = path.join(process.cwd(), 'src/gf/data')
const EFFECTS = JSON.parse(fs.readFileSync(path.join(DATA, 'status-effects.json'), 'utf8')) as StatusEffect[]
const CATEGORY = new Map(EFFECTS.map((e) => [e.name, e.category]))

const ENEMY_TARGETS: Record<string, KitScope> = {
  Single: 'single',
  SelectedTarget: 'single',
  AttackerAsTarget: 'single',
  SingleExceptSelf: 'single',
  EnemyWithHighestStat: 'single',
  RandomEnemyAlive: 'single',
  RandomEnemyAliveExceptMainTarget: 'single',
  AllEnemy: 'aoe',
  AllEnemyExceptMainTarget: 'aoe',
}
const ALLY_TARGETS: Record<string, KitScope> = {
  Self: 'self',
  AllAlly: 'allies',
  AllAlliesExceptSelf: 'allies',
  AllyWithLeastStat: 'ally',
  AllyWithLeastStatExceptSelf: 'ally',
  AllyWithHighestStat: 'ally',
  AllyWithHighestStatExceptSelf: 'ally',
  RandomAllyAlive: 'ally',
  RandomAllyAliveExceptSelf: 'ally',
}

const AMBIGUOUS = new Set(['Single', 'SelectedTarget', 'SingleExceptSelf'])

// The export's structured list spells a few effects differently from the status effect list.
const ALIAS: Record<string, string> = { 'Block Debuff': 'Block Debuffs' }

// Effects the text places that the structured list leaves out ([Shield], [Barrier], most
// [Bleed]…): the last verb before the name says whether it's put on someone or only mentioned
// ("enemies under [Acid]", "if the target has [Bleed]").
const VERB_RE = /\b(plac\w*|inflict\w*|appl(?:y|ies|ying)|grant\w*|gain\w*|giv\w*|under|with|has|have|if|remov\w*|steal\w*|consum\w*|against|while|without|per|each|by|is|are|immune)\b/gi
const PLACE_VERB = /^(plac|inflict|appl)/i
const SELF_VERB = /^(gain|grant|giv)/i

// Skill text sentences, split so "Attack 1 enemy …, then heal all allies" reads as two parts.
const parts = (t: string) => t.split(/(?<=[.!?])\s+|\n+|,\s*then\s+|\bthen\b/i).map((s) => s.trim()).filter(Boolean)

const HEAL_RE = /\b(heal|heals|healing|restore[sd]?)\b/i
const LIFESTEAL_RE = /heal[s]? (?:this hero )?(?:for |by )?\d+% of (?:the )?damage (?:inflicted|dealt)/i

export const UTILITY = {
  maxHp: '% Max HP damage',
  destroyHp: 'Destroys Max HP',
  ignoreDef: 'Ignores DEF',
  extraTurn: 'Extra Turn',
  tmUp: 'Turn Meter up',
  tmDown: 'Turn Meter down',
  strip: 'Removes enemy buffs',
  steal: 'Steals buffs',
  cleanse: 'Removes ally debuffs',
  revive: 'Revive',
  lifesteal: 'Lifesteal',
  divinity: 'Divinity gain',
} as const

function tagHero(skills: Skill[]): KitTags {
  const t = new KitTagger()
  for (const s of skills) {
    if (s.type === 'Imprint' || s.type === 'Leader Bonus') continue
    const raw = s.description ?? ''
    const text = raw.replace(/\[|\]/g, '')

    // Status effects, from the structured list. An effect is filed by who it lands on, so a
    // "buff" category effect placed on enemies (rare) still reads as something done to them.
    const listed = new Set((s.effects ?? []).map((e) => ALIAS[e.effect_name] ?? e.effect_name))
    for (const e of s.effects ?? []) {
      const name = ALIAS[e.effect_name] ?? e.effect_name
      if (!name || name === 'Unknown' || !CATEGORY.has(name)) continue
      const cat = CATEGORY.get(name)!
      // "Single" / "SelectedTarget" is whoever the skill targets, which is an ally for a
      // support skill, so the effect's own category decides the side for those.
      const ambiguous = AMBIGUOUS.has(e.target)
      const enemy = cat !== 'buff' ? ENEMY_TARGETS[e.target] : ambiguous ? undefined : ENEMY_TARGETS[e.target]
      const ally = cat === 'buff' ? (ambiguous ? 'ally' : ALLY_TARGETS[e.target]) : undefined
      if (enemy) t.effect(cat === 'disable' ? 'control' : 'debuff', name, enemy)
      else if (ally) {
        t.effect('buff', name, ally)
        if (baseEffectName(name) === 'Mend') t.add('heal', ally === 'self' ? HEAL.self : ally === 'ally' ? HEAL.ally : HEAL.allies)
      }
    }

    for (const p of parts(raw)) {
      for (const m of p.matchAll(/\[([^\]]+)\]/g)) {
        const name = m[1].trim()
        const cat = CATEGORY.get(name)
        if (!cat || listed.has(name)) continue
        const verb = [...p.slice(0, m.index).matchAll(VERB_RE)].at(-1)?.[1] ?? ''
        if (!PLACE_VERB.test(verb) && !SELF_VERB.test(verb)) continue
        if (cat === 'buff') {
          const scope: KitScope = /\b(all allies|each ally|every ally)\b/i.test(p)
            ? 'allies'
            : SELF_VERB.test(verb) || /\bthis hero\b/i.test(p) ? 'self' : 'ally'
          t.effect('buff', name, scope)
          if (baseEffectName(name) === 'Mend') t.add('heal', scope === 'self' ? HEAL.self : scope === 'ally' ? HEAL.ally : HEAL.allies)
        } else if (PLACE_VERB.test(verb)) {
          t.effect(cat === 'disable' ? 'control' : 'debuff', name, /\b(all enemies|each enemy|every enemy|each target|all targets)\b/i.test(p) ? 'aoe' : 'single')
        }
      }
    }

    for (const p of parts(text)) {
      // Damage targeting.
      if (/\battacks? 1 enemy\b|\battacks? the target\b/i.test(p)) t.add('damage', DAMAGE.single)
      if (/\battacks? all enemies\b/i.test(p)) t.add('damage', DAMAGE.aoe)
      if (/\battacks?\b[^.]*\b(random (enemy|enemies|targets?)|at random)\b/i.test(p)) t.add('damage', 'Random targets')

      // Healing.
      if (LIFESTEAL_RE.test(p)) t.add('utility', UTILITY.lifesteal)
      else if (HEAL_RE.test(p) && !/destroy/i.test(p)) {
        const all = /\b(all allies|each ally|every ally)\b/i.test(p)
        const one = /\b(1 ally|an ally|the ally|that ally|them|the lowest hp ally|ally with (the )?(lowest|least))\b/i.test(p)
        if (all) t.add('heal', HEAL.allies)
        if (one) t.add('heal', HEAL.ally)
        if (/\bthis hero\b/i.test(p) || (!all && !one && /^(?:also,? )?heal \d+%/i.test(p))) t.add('heal', HEAL.self)
      }
      if (/\brevive/i.test(p) && !/cannot be revived|block revive/i.test(p)) t.add('utility', UTILITY.revive)

      // Utility that matters against bosses.
      if (/\b(target|enemy)['’]?s? (current )?max ?hp\b|\benemy max ?hp\b|\bof their max ?hp\b/i.test(p) && !HEAL_RE.test(p)) {
        if (/destroy/i.test(p)) t.add('utility', UTILITY.destroyHp)
        else t.add('utility', UTILITY.maxHp)
      } else if (/\bdestroy\b[^.]*max ?hp/i.test(p)) t.add('utility', UTILITY.destroyHp)
      if (/\bignor\w*\b[^.]*\bDEF\b/i.test(p)) t.add('utility', UTILITY.ignoreDef)
      if (/\bextra turn\b/i.test(p)) t.add('utility', UTILITY.extraTurn)
      if (/\b(increase|fill|boost)\w*\b[^.]*turn meter/i.test(p)) t.add('utility', UTILITY.tmUp)
      if (/\b(decrease|reduce|drain|lower)\w*\b[^.]*turn meter/i.test(p)) t.add('utility', UTILITY.tmDown)
      if (/\bsteal\b[^.]*\bbuff/i.test(p)) t.add('utility', UTILITY.steal)
      else if (/\b(remove|destroy|strip)\w*\b[^.]*\bbuffs?\b/i.test(p) && /\b(enemy|enemies|target)\b/i.test(p) && !/\bdebuff/i.test(p))
        t.add('utility', UTILITY.strip)
      if (/\bremove\w*\b[^.]*\bdebuffs?\b/i.test(p) && /\b(all(y|ies)|this hero)\b/i.test(p)) t.add('utility', UTILITY.cleanse)
      if (/\bincrease\w*\b[^.]*\bdivinity\b/i.test(p) && !/divinity cost/i.test(p)) t.add('utility', UTILITY.divinity)
    }
  }
  return t.done()
}

let cache: Map<string, KitTags> | null = null

/** slug → kit tags, for every hero with a page file. */
export function getGfKitTags(): Map<string, KitTags> {
  if (cache) return cache
  const dir = path.join(DATA, 'game/heroes')
  const out = new Map<string, KitTags>()
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue
    const h = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { skills?: Skill[] }
    out.set(f.slice(0, -5), tagHero(h.skills ?? []))
  }
  if (process.env.NODE_ENV === 'production') cache = out
  return out
}

/** Effect name (and merged base name) → icon, for the filter chips. */
export function gfEffectIcons(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const e of EFFECTS) {
    out[e.name] = e.image
    const b = baseEffectName(e.name)
    if (!out[b] || e.name.endsWith(' I')) out[b] = e.image
  }
  return out
}
