import fs from 'fs'
import path from 'path'
import { DAMAGE, HEAL, KitTagger, type KitScope, type KitTags } from '@/src/qgg/kit-filters'
import type { Kind, Skill } from './data'

// Invokers kit tags for the tier list filters (src/qgg/kit-filters.ts), read at build time from
// each unit file (src/inv/data/units/<kind>s/<slug>.json, written by sync-invokers.mjs). The kit
// text is the game's own and very regular: "Attacks 8 enemies in a 3m radius…", "Casts a
// [25% Weaken] debuff on the targets…", "Heals the ally with the lowest HP%…". The max-level
// text is used, and each skill's `effects` list says which bracketed names are buffs/debuffs.

const DATA = path.join(process.cwd(), 'src/inv/data/units')

// Effects that take a unit out of the fight (or force it), going by the game's own description.
const CONTROL_RE = /cannot move|cannot (?:\w+ )?attack|forced to attack|prevents the recipient|disables the recipient/i
// Crowd control the game describes in text only, with no status effect.
const TEXT_CONTROL: [RegExp, string][] = [
  [/\blaunch(es|ing)?\b/i, 'Launch'],
  [/\bknock(s|ing)? (\w+ )?back\b|\bknockback\b/i, 'Knockback'],
  [/\bpull(s|ing)? (the |all )?(targets?|enemies|enemy)\b/i, 'Pull'],
]

export const INV_UTILITY = {
  maxHp: '% Max HP damage',
  cleanse: 'Removes ally debuffs',
  strip: 'Removes enemy buffs',
  revive: 'Revive',
  lifesteal: 'Lifesteal',
  extend: 'Extends debuffs',
  cooldown: 'Cooldown reduction',
  mana: 'Mana gain',
} as const

const num = (s: string | undefined) => (s ? Number(s) : NaN)

/** Who "on …" points at, for the sentence an effect sits in. */
function scopeOf(after: string, group: 'Buffs' | 'Debuffs', selfNames: RegExp, skillAoe: boolean): KitScope | null {
  const a = after.trim()
  if (group === 'Debuffs') {
    if (/^(on|to) (the targets|all enemies|each target|the \d+ enemies|\d+ (random )?enemies)/i.test(a)) {
      const n = num(a.match(/(\d+) (?:random )?enemies/)?.[1])
      return n === 1 ? 'single' : 'aoe'
    }
    if (/^(on|to) (the target|1 (random )?enemy|the enemy)/i.test(a)) return 'single'
    if (/^(on|to) (.*?\benem(y|ies))/i.test(a)) return /enemies/i.test(a.split(/[,.]/)[0]) ? 'aoe' : 'single'
    return skillAoe ? 'aoe' : 'single'
  }
  if (selfNames.test(a.split(/[,.]/)[0]) && !/&|\band\b/.test(a.split(/[,.]/)[0])) return 'self'
  if (/^(on|to) (the bound invoker|the ally|the other ally|1 (random )?ally|the target\b(?!s))/i.test(a)) return 'ally'
  const n = num(a.match(/(\d+) (?:other |random )?all(?:y|ies)/)?.[1])
  if (!Number.isNaN(n)) return n === 1 ? 'ally' : 'allies'
  if (/^(on|to) (the targets|all allies|allies)/i.test(a)) return 'allies'
  if (/^(on|to) /i.test(a) && selfNames.test(a)) return 'self'
  return skillAoe ? 'allies' : null
}

function tagUnit(name: string, skills: Skill[]): KitTags {
  const t = new KitTagger()
  const first = name.split(/[\s,]+/)[0]
  const selfNames = new RegExp(`^(on|to) (${[name, first].map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|themselves|itself|himself|herself)\\b`, 'i')
  const selfHeal = new RegExp(`^heals? (${[name, first].map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|themselves|itself)\\b`, 'i')
  for (const s of skills) {
    const text = s.levels.at(-1)?.text ?? ''
    const groups = new Map(s.effects.map((e) => [e.label, e]))
    const isCombo = s.type === 'Combo'
    for (const line of text.split('\n')) {
      for (const sent of line.split(/(?<=\.)\s+/)) {
        const p = sent.replace(/^#\d+\s*/, '').trim()
        if (!p) continue

        // Damage. Every Combo hits one enemy, so a Combo only counts when it goes AoE.
        if (/^(selects [^.]*?\. )?attacks?\b/i.test(p) || /\battacks (the )?\d+ enem/i.test(p)) {
          const n = num(p.match(/attacks (?:the )?(\d+) (?:random )?enem/i)?.[1])
          const aoe = /attacks all enemies/i.test(p) || (!Number.isNaN(n) && n > 1) || (/attacks the targets/i.test(p) && s.aoe)
          if (aoe) t.add('damage', DAMAGE.aoe)
          else if (!isCombo && /attacks? (1 |the )?(random )?(enemy|target)\b/i.test(p)) t.add('damage', DAMAGE.single)
        }

        // Status effects: "[25% DEF Up] buff on …".
        for (const m of p.matchAll(/\[(?:[\d.]+%? )?([^\]]+)\]\s*(?:buffs?|debuffs?)?([^.]*)/g)) {
          const label = m[1].trim()
          const e = groups.get(label)
          if (!e) continue
          const group = e.group === 'Buffs' ? 'Buffs' : 'Debuffs'
          const scope = scopeOf(m[2], group, selfNames, s.aoe)
          if (group === 'Buffs') {
            t.effect('buff', label, scope)
            if (label === 'Regeneration') t.add('heal', scope === 'self' ? HEAL.self : scope === 'ally' ? HEAL.ally : HEAL.allies)
          } else t.effect(CONTROL_RE.test(e.description) ? 'control' : 'debuff', label, scope)
        }
        for (const [re, label] of TEXT_CONTROL) if (re.test(p)) t.effect('control', label, s.aoe || /\btargets\b/.test(p) ? 'aoe' : 'single')

        // Healing.
        if (/^heals?\b|\brestor(es|ing) [^.]*\bHP\b/i.test(p) && !/mana/i.test(p)) {
          if (selfHeal.test(p)) {
            t.add('heal', HEAL.self)
            if (/damage dealt/i.test(p)) t.add('utility', INV_UTILITY.lifesteal)
          } else if (/^heals? (the ally|the other ally|1 ally|the target\b(?!s))/i.test(p)) t.add('heal', HEAL.ally)
          else if (/^heals? (the )?\d+ (other )?allies|^heals? (all allies|the targets|allies)/i.test(p)) {
            const n = num(p.match(/(\d+) (?:other )?allies/)?.[1])
            t.add('heal', n === 1 ? HEAL.ally : HEAL.allies)
          }
        }

        // Utility.
        if (/\brevive/i.test(p) && !/cannot be revived/i.test(p)) t.add('utility', INV_UTILITY.revive)
        if (/\bremoves? [^.]*\bdebuffs?\b/i.test(p) && !/\benem/i.test(p)) t.add('utility', INV_UTILITY.cleanse)
        if (/\bremoves? [^.]*\bbuffs?\b/i.test(p) && !/\bdebuff/i.test(p)) t.add('utility', INV_UTILITY.strip)
        if (/extends the duration of [^.]*debuffs?/i.test(p)) t.add('utility', INV_UTILITY.extend)
        if (/\b(reduces?|decreases?) [^.]*cooldowns?\b/i.test(p) && !/\benem/i.test(p)) t.add('utility', INV_UTILITY.cooldown)
        if (/\b(gains?|restores?|generates?|grants?) [^.]*\bmana\b/i.test(p)) t.add('utility', INV_UTILITY.mana)
        if (/% of (their|the target'?s?|its) max(imum)? hp/i.test(p) && /damage|deal/i.test(p)) t.add('utility', INV_UTILITY.maxHp)
      }
    }
  }
  return t.done()
}

const cache = new Map<Kind, Map<string, KitTags>>()

/** slug → kit tags for every Invoker or Titan. */
export function getInvKitTags(kind: Kind): Map<string, KitTags> {
  const hit = cache.get(kind)
  if (hit) return hit
  const dir = path.join(DATA, kind === 'Titan' ? 'titans' : 'invokers')
  const out = new Map<string, KitTags>()
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue
    const u = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { name: string; skills: Skill[] }
    out.set(f.slice(0, -5), tagUnit(u.name, u.skills ?? []))
  }
  if (process.env.NODE_ENV === 'production') cache.set(kind, out)
  return out
}
