import { DAMAGE, HEAL, KitTagger, type KitScope, type KitTags } from '@/src/qgg/kit-filters'

// Void Hunters kit tags for the tier list filters (src/qgg/kit-filters.ts). The kit lives in
// hunters.json (written by scripts/sync-vh-kits.mjs from the game's balance data): each skill has
// the game's own tags (AoE, Melee, Ranged, Healing, Turn Meter Up, Debuff Dispel…) and its text
// names status effects in plain words ("inflicting Health Recovery Down for 2 turns").
// Effects are matched against the *visible* status effect list only (src/vh/lib/status-effects.ts
// drops hidden ones), so nothing Quantum has taken offline shows up as a filter.

type VhSkill = { type?: string; tags?: string[]; description?: string | null }
type VhEffect = { name: string; description?: string | null; unique?: boolean }

// Words that put an effect on someone, and words that only mention one (conditions, removal).
const VERB_RE =
  /\b(inflict\w*|appl(?:y|ies|ying)|plac\w*|gain\w*|grant\w*|giv\w*|receiv\w*|remov\w*|dispel\w*|cleans\w*|has|had|have|having|under|if|immune|immunity|los(?:e|es|ing)|without|is|are|consum\w*|spend\w*|transfer\w*|extend\w*|steal\w*|while|against|ignor\w*|end\w*|per|each|with|when|suffer\w*|by)\b/gi
const ENEMY_VERB = /^(inflict|appl|plac)/i
const ALLY_VERB = /^(gain|grant|giv|receiv)/i

const CONTROL_RE = /\b(skip|skipped|cannot act|can't act|cannot use|can only use|automatically use basic skill|forced|unable to act|loses? (?:its|their|the) turn)\b/i

const TAG_UTILITY: Record<string, string> = {
  'Turn Meter Up': 'Turn Meter up',
  'Turn Meter Down': 'Turn Meter down',
  'Debuff Dispel': 'Removes ally debuffs',
  'Buff Dispel': 'Removes enemy buffs',
  'Cooldowns Down': 'Cooldowns down',
  'Cooldowns Up': 'Cooldowns up (enemies)',
  'Bonus Turn': 'Extra turn',
  Revive: 'Revive',
  Counter: 'Counterattack',
  Summon: 'Summon',
  Assists: 'Assists',
  'Void Touch Cleanse': 'Void Touch cleanse',
  'Debuff Dur. Up': 'Extends debuffs',
  'Buff Dur. Up': 'Extends buffs',
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function buildVhKitTags(
  hunters: { id: string; name: string; skills?: VhSkill[] }[],
  effects: VhEffect[],
): Map<string, KitTags> {
  // Longest names first, so "Attack Up" isn't read inside "Crit Damage Up"-style names.
  // One hunter's own effects (vows, Snares…) aren't something to search a roster for.
  const names = effects.filter((e) => !e.unique && !/\bVow/.test(e.name)).map((e) => e.name).filter(Boolean).sort((a, b) => b.length - a.length)
  const nameRe = new RegExp(`\\b(${names.map(esc).join('|')})\\b`, 'g')
  const control = new Set(effects.filter((e) => CONTROL_RE.test(e.description ?? '')).map((e) => e.name))

  type Mention = { hunter: string; name: string; side: 'enemy' | 'ally' | null; scope: KitScope | null }
  const mentions: Mention[] = []
  const plain = new Map<string, KitTagger>()

  for (const h of hunters) {
    const t = new KitTagger()
    plain.set(h.id, t)
    const firstName = h.name.split(/[\s,]+/)[0]
    for (const s of h.skills ?? []) {
      const tags = s.tags ?? []
      const text = (s.description ?? '').replace(/\[[^\]]*\]/g, ' ')
      if (tags.includes('Damage')) t.add('damage', tags.includes('AoE') || /\b(to|on|hits?) all enemies\b/i.test(text) ? DAMAGE.aoe : DAMAGE.single)
      if (tags.includes('Damage') && tags.includes('AoE') && /\btarget enemy\b/i.test(text)) t.add('damage', DAMAGE.single)
      for (const tag of tags) if (TAG_UTILITY[tag]) t.add('utility', TAG_UTILITY[tag])
      if (tags.includes('Shield')) t.add('utility', 'Shield')

      for (const sent of text.split(/(?<=[.!?])\s+|\n+|,\s*(?:then|and then)\s+/i)) {
        const p = sent.trim()
        if (!p) continue
        const allies = /\b(all allies|each ally|every ally|allies)\b/i.test(p)
        const ally = /\b(an ally|target ally|the ally|ally with|1 ally|random ally)\b/i.test(p)

        // Healing.
        if (tags.includes('Healing') && /\b(heal\w*|restor\w*|recover\w*)\b/i.test(p) && !/health recovery (down|up)/i.test(p)) {
          if (allies) t.add('heal', HEAL.allies)
          else if (ally) t.add('heal', HEAL.ally)
          else t.add('heal', HEAL.self)
        }

        // Status effects.
        for (const m of p.matchAll(nameRe)) {
          const before = p.slice(0, m.index)
          const verbs = [...before.matchAll(VERB_RE)]
          const verb = verbs.at(-1)?.[1] ?? ''
          const side = ENEMY_VERB.test(verb) ? 'enemy' : ALLY_VERB.test(verb) ? 'ally' : verbs.length ? 'skip' : null
          if (side === 'skip') continue
          const enemies = /\b(all enemies|each enemy|every enemy|enemies)\b/i.test(p)
          let scope: KitScope | null = null
          if (side === 'enemy') scope = enemies ? 'aoe' : 'single'
          else if (side === 'ally') {
            const who = p.slice(Math.max(0, (verbs.at(-1)?.index ?? 0) - 40))
            scope = /\b(all allies|each ally|every ally|allies)\b/i.test(who)
              ? 'allies'
              : /\b(an ally|target ally|the ally|ally with|1 ally|random ally)\b/i.test(who)
                ? 'ally'
                : new RegExp(`\\b(${esc(firstName)}|this hunter|gains?)\\b`, 'i').test(who)
                  ? 'self'
                  : null
          }
          mentions.push({ hunter: h.id, name: m[1], side, scope })
        }
      }
    }
  }

  // Mentions with no verb ("… and Attack Down for 2 turns") take the side the effect has
  // everywhere else in the game.
  const sides = new Map<string, { enemy: number; ally: number }>()
  for (const m of mentions) {
    if (!m.side) continue
    const c = sides.get(m.name) ?? { enemy: 0, ally: 0 }
    c[m.side]++
    sides.set(m.name, c)
  }
  for (const m of mentions) {
    const c = sides.get(m.name)
    const side = m.side ?? (c ? (c.enemy >= c.ally ? 'enemy' : 'ally') : null)
    if (!side) continue
    // A lone "gain Poison"-style reading of an effect that's a debuff everywhere else is a
    // misread of a condition, not a buff.
    if (c && side === 'ally' && c.enemy >= 3 * c.ally) continue
    const t = plain.get(m.hunter)!
    if (side === 'enemy') t.effect(control.has(m.name) ? 'control' : 'debuff', m.name, m.scope)
    else t.effect('buff', m.name, m.scope)
  }

  return new Map([...plain].map(([id, t]) => [id, t.done()]))
}
