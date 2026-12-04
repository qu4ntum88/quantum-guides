// Kit filters: "who brings AoE DEF Down?", "who heals all allies?", shared by every game's
// tier list / grid. Each game's tagger (src/<game>/lib/kit-tags.ts) reads its kit data at build
// time and returns, per unit, a KitTags record. Values are kept compact because they ship in the
// page payload: one string per effect, with the targets it reaches after an "@"
// ("DEF Down II@single,aoe"), and plain strings for the unscoped groups ("AoE", "Self").
// Isomorphic: no fs here, so the client matcher can import it.

/** Who an effect lands on. Enemy side: single | aoe. Ally side: self | ally | allies. */
export type KitScope = 'single' | 'aoe' | 'self' | 'ally' | 'allies'

export const ENEMY_SCOPES = [
  { value: 'single', label: 'Single target' },
  { value: 'aoe', label: 'AoE' },
] as const
export const ALLY_SCOPES = [
  { value: 'self', label: 'Self' },
  { value: 'ally', label: 'Single ally' },
  { value: 'allies', label: 'All allies' },
] as const

/** Filter keys, in the order the filter bar shows them. */
export const KIT_KEYS = ['damage', 'heal', 'debuff', 'control', 'buff', 'utility'] as const
export type KitKey = (typeof KIT_KEYS)[number]

export type KitTags = Partial<Record<KitKey, string[]>>

export const DAMAGE = { single: 'Single target', aoe: 'AoE' } as const
export const HEAL = { self: 'Self', ally: 'Single ally', allies: 'All allies' } as const

/** Collects one unit's tags while a tagger walks its kit. */
export class KitTagger {
  private plain: Partial<Record<KitKey, Set<string>>> = {}
  private scoped: Partial<Record<KitKey, Map<string, Set<KitScope>>>> = {}

  add(key: KitKey, value: string) {
    ;(this.plain[key] ??= new Set()).add(value)
  }

  /** An effect applied to someone. `scope` null = we know it's applied but not to whom. */
  effect(key: 'debuff' | 'control' | 'buff', name: string, scope: KitScope | null) {
    const m = (this.scoped[key] ??= new Map())
    const s = m.get(name) ?? new Set<KitScope>()
    if (scope) s.add(scope)
    m.set(name, s)
  }

  done(): KitTags {
    const out: KitTags = {}
    for (const k of KIT_KEYS) {
      const vals: string[] = [...(this.plain[k] ?? [])]
      for (const [name, scopes] of this.scoped[k] ?? []) vals.push(scopes.size ? `${name}@${[...scopes].join(',')}` : name)
      if (vals.length) out[k] = vals.sort()
    }
    return out
  }
}

/** "DEF Down II" → "DEF Down" (Godforge ranks its effects I / II / III). */
export const baseEffectName = (n: string) => n.replace(/ (I{1,3}|IV)$/, '')

/** Does a unit's value list have `sel` (optionally on `scope`)? */
export function kitHas(values: string[] | null | undefined, sel: string, scope: string, mergeRanks: boolean): boolean {
  if (!values) return false
  for (const v of values) {
    const at = v.indexOf('@')
    const name = at < 0 ? v : v.slice(0, at)
    if ((mergeRanks ? baseEffectName(name) : name) !== sel) continue
    if (!scope) return true
    if (at >= 0 && v.slice(at + 1).split(',').includes(scope)) return true
  }
  return false
}

export interface KitFilterDef {
  key: KitKey
  label: string
  param: string
  options: string[]
  /** Unmerged option list for the "Exact rank" switch (Godforge's I / II). */
  exactOptions?: string[]
  scopes?: readonly { value: string; label: string }[]
  /** Shown at the top of the panel. */
  note?: string
}

const ORDER: Partial<Record<KitKey, string[]>> = {
  damage: [DAMAGE.single, DAMAGE.aoe],
  heal: [HEAL.self, HEAL.ally, HEAL.allies],
}

/**
 * Filter definitions from every unit's tags. Effect options are listed most-common first,
 * so the useful ones sit at the top of a long panel.
 */
export function kitFilterDefs(all: KitTags[], opts: { mergeRanks?: boolean } = {}): KitFilterDef[] {
  const labels: Record<KitKey, string> = {
    damage: 'Damage',
    heal: 'Healing',
    debuff: 'Debuffs',
    control: 'Control',
    buff: 'Buffs',
    utility: 'Utility',
  }
  const notes: Record<KitKey, string> = {
    damage: 'How their attacks hit. Picking several shows units with every pick.',
    heal: 'Who their heals reach. Picking several shows units with every pick.',
    debuff: 'Debuffs they put on enemies. Pick a target to see only single-target or AoE uses.',
    control: 'Crowd control they put on enemies. Pick a target to see only single-target or AoE uses.',
    buff: 'Buffs they give. Pick a target to see only buffs on themselves, one ally or the whole team.',
    utility: 'Picking several shows units with every pick.',
  }
  const out: KitFilterDef[] = []
  for (const key of KIT_KEYS) {
    const counts = new Map<string, number>()
    const exact = new Map<string, number>()
    for (const t of all) {
      const seen = new Set<string>()
      for (const v of t[key] ?? []) {
        const name = v.split('@')[0]
        exact.set(name, (exact.get(name) ?? 0) + 1)
        const b = opts.mergeRanks ? baseEffectName(name) : name
        if (!seen.has(b)) counts.set(b, (counts.get(b) ?? 0) + 1)
        seen.add(b)
      }
    }
    if (!counts.size) continue
    const byCount = (m: Map<string, number>) => [...m.keys()].sort((a, b) => m.get(b)! - m.get(a)! || a.localeCompare(b))
    const fixed = ORDER[key]
    const options = fixed ? [...fixed.filter((v) => counts.has(v)), ...byCount(counts).filter((v) => !fixed.includes(v))] : byCount(counts)
    const scoped = key === 'debuff' || key === 'control' || key === 'buff'
    out.push({
      key,
      label: labels[key],
      param: key,
      options,
      exactOptions: opts.mergeRanks && scoped && exact.size > counts.size ? byCount(exact) : undefined,
      scopes: scoped ? (key === 'buff' ? ALLY_SCOPES : ENEMY_SCOPES) : undefined,
      note: notes[key],
    })
  }
  return out
}

/** Clause-level target reading shared by the text-based taggers (Void Hunters, DC: Dark Legion). */
export function splitClauses(text: string): string[] {
  return text
    .replace(/\[(\d+(?:\.\d+)?%?(?:\/\d+(?:\.\d+)?%?)+)\]/g, '$1') // DCDL's [1/2/3%] value tokens
    .split(/(?<=[.;!?])\s+|\n+|,\s*(?:then|and then|while|after which)\s+/i)
    .map((s) => s.trim())
    .filter(Boolean)
}
