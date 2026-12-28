import fs from 'fs'
import path from 'path'
import { CLASSES, TIERS, TITAN_ROLES } from './constants'

// Invokers: Titan Legacy data, written by scripts/sync-invokers.mjs from the game-data
// export. Read at build time; every page under /games/invokers is static.

export type Kind = 'Invoker' | 'Titan'

export interface RosterEntry {
  slug: string
  kind: Kind
  name: string
  faction: string
  rarity: string
  class: string | null
  element: string | null
  soulSign: string | null
  role: string | null
  portrait: string
  aoe: number
  effects: string[]
  max: { hp: string | null; atk: string | null; def: string | null }
  /** tier-list id → tier */
  ratings: Record<string, string>
  /** `own` marks a unit rated by us, where `score` only orders the board. */
  overall: { tier: string; score: number; lists: number; own?: boolean } | null
}

export interface SkillLevel {
  level: number
  crown: boolean
  cooldown: string
  cost: string
  text: string
}

export interface Skill {
  name: string
  type: string
  label: string
  aoe: boolean
  icon: string | null
  effects: { label: string; group: string; description: string }[]
  manaGen: { ult: string | null; titan: string | null } | null
  levels: SkillLevel[]
}

export interface Unit extends Omit<RosterEntry, 'aoe' | 'effects' | 'max'> {
  gender: string | null
  fullArt: string
  stats: { base: Record<string, string>; max: Record<string, string> }
  skills: Skill[]
  tolerances: { label: string; byLevel: string[] }[]
  bio: string
}

export interface TierList {
  id: string
  kind: Kind
  boss: string
  rows: { tier: string; groups: { role: string; members: string[] }[] }[]
}

type Chip = { icon: string | null; color: string | null }
export interface Meta {
  element: Record<string, Chip>
  class: Record<string, Chip>
  faction: Record<string, Chip>
  soulSign: Record<string, Chip>
  role: Record<string, Chip>
  tolerance: Record<string, Chip>
}

const DATA = path.join(process.cwd(), 'src/inv/data')
const read = <T,>(rel: string): T => JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8'))
// Cache in production builds only, so a re-sync shows up in `next dev` without a restart.
const CACHE = process.env.NODE_ENV === 'production'

// Non-boss key exported from the game data alongside real boss lists (spelled both ways there); hide it.
const HIDDEN_TIER_LISTS = new Set(['battle-stats', 'battle stats'])

/**
 * Our own Invoker and Titan ratings (our-tiers.json, never written by the sync):
 * overall plus a tier per boss, Campaign and PvP, each in rank order. They replace
 * the game's official boss lists. A unit the file doesn't have yet keeps the
 * official ones.
 */
interface OurTiers {
  overall: { id: string; tier: string }[]
  lists: Record<string, Record<string, string[]>>
}

type OurFile = OurTiers & { titans: OurTiers }

let ours: OurFile | null = null
const getOurFile = (): OurFile => (CACHE ? (ours ??= read<OurFile>('our-tiers.json')) : read<OurFile>('our-tiers.json'))
const getOurs = (kind: Kind): OurTiers => (kind === 'Titan' ? getOurFile().titans : getOurFile())

/** Lists we add on top of the game's boss lists. */
const MODE_LISTS = [
  { id: 'campaign', boss: 'Campaign' },
  { id: 'pvp', boss: 'PvP' },
]

function loadRoster(): RosterEntry[] {
  const byKind = (kind: Kind) => {
    const { overall, lists } = getOurs(kind)
    const rank = new Map(overall.map((o, i) => [o.id, { tier: o.tier, i }]))
    const rated = new Map<string, Record<string, string>>()
    for (const [list, tiers] of Object.entries(lists)) {
      for (const [tier, slugs] of Object.entries(tiers)) {
        for (const slug of slugs) rated.set(slug, { ...rated.get(slug), [list]: tier })
      }
    }
    return { rank, rated, total: overall.length }
  }
  const kinds = { Invoker: byKind('Invoker'), Titan: byKind('Titan') }
  return read<RosterEntry[]>('roster.json').map((raw) => {
    const u = {
      ...raw,
      ratings: Object.fromEntries(Object.entries(raw.ratings).filter(([id]) => !HIDDEN_TIER_LISTS.has(id))),
    }
    const { rank, rated, total } = kinds[u.kind]
    const o = rank.get(u.slug)
    if (!o) return u
    const ratings = { ...u.ratings, ...rated.get(u.slug) }
    const score = (100 * (total - o.i)) / total
    return { ...u, ratings, overall: { tier: o.tier, score, lists: Object.keys(ratings).length, own: true } }
  })
}

let roster: RosterEntry[] | null = null
export const getRoster = (): RosterEntry[] => (CACHE ? (roster ??= loadRoster()) : loadRoster())
export const getInvokers = () => getRoster().filter((r) => r.kind === 'Invoker')
export const getTitans = () => getRoster().filter((r) => r.kind === 'Titan')

export function getUnit(kind: Kind, slug: string): Unit | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null
  try {
    const unit = read<Unit>(`units/${kind === 'Titan' ? 'titans' : 'invokers'}/${slug}.json`)
    const row = getRoster().find((r) => r.kind === kind && r.slug === slug)
    return row ? { ...unit, ratings: row.ratings, overall: row.overall } : unit
  } catch {
    return null
  }
}

/** List rows from our ratings: our rank order within a tier, unlisted units last. */
function ourRows(kind: Kind, listId: string): TierList['rows'] {
  const units = getRoster().filter((u) => u.kind === kind)
  const order = new Map(Object.values(getOurs(kind).lists[listId] ?? {}).flat().map((s, i) => [s, i]))
  const sorted = [...units].sort((a, b) => (order.get(a.slug) ?? 1e9) - (order.get(b.slug) ?? 1e9))
  const roles: string[] = [...(kind === 'Titan' ? TITAN_ROLES : CLASSES)]
  return TIERS.map((tier) => ({
    tier,
    groups: roles.map((role) => ({
      role,
      members: sorted
        .filter((u) => (kind === 'Titan' ? u.role : u.class) === role && u.ratings[listId] === tier)
        .map((u) => u.slug),
    })),
  })).filter((r) => r.groups.some((g) => g.members.length))
}

function loadTierLists(): TierList[] {
  const official = read<TierList[]>('tier-lists.json').filter((l) => !HIDDEN_TIER_LISTS.has(l.id))
  return (['Invoker', 'Titan'] as const).flatMap((kind) =>
    [...MODE_LISTS, ...official.filter((l) => l.kind === kind)].map((l) => ({
      id: l.id,
      boss: l.boss,
      kind,
      rows: ourRows(kind, l.id),
    })),
  )
}

let lists: TierList[] | null = null
export const getTierLists = (kind?: Kind): TierList[] => {
  const all = CACHE ? (lists ??= loadTierLists()) : loadTierLists()
  return kind ? all.filter((l) => l.kind === kind) : all
}

/** True for Campaign and PvP, which are modes and not boss fights. */
export const isModeList = (id: string) => MODE_LISTS.some((m) => m.id === id)

let meta: Meta | null = null
export const getMeta = (): Meta => (CACHE ? (meta ??= read<Meta>('meta.json')) : read<Meta>('meta.json'))

/** "Last updated" for the Invokers data: the date the sync last wrote roster.json, from data-updated.json. */
export function getInvUpdatedISO(): string | null {
  try {
    const stamps = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/dcdl/data/data-updated.json'), 'utf8'))
    return stamps['inv/roster.json'] ?? null
  } catch {
    return null
  }
}

export interface EffectEntry {
  label: string
  group: string
  description: string
  /** Units with a skill that applies it, as roster slugs by kind. */
  invokers: string[]
  titans: string[]
}

/** Every status effect named in a skill, with the Invokers and Titans whose kits apply it. */
export function getEffects(): EffectEntry[] {
  const map = new Map<string, EffectEntry>()
  for (const r of getRoster()) {
    const u = getUnit(r.kind, r.slug)
    if (!u) continue
    for (const s of u.skills) {
      for (const e of s.effects) {
        let entry = map.get(e.label)
        if (!entry) map.set(e.label, (entry = { label: e.label, group: e.group, description: e.description, invokers: [], titans: [] }))
        const bucket = r.kind === 'Titan' ? entry.titans : entry.invokers
        if (!bucket.includes(r.slug)) bucket.push(r.slug)
      }
    }
  }
  return [...map.values()].sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label))
}
