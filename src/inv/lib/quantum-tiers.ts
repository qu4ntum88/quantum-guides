import fs from 'fs'
import path from 'path'
import { getOfficialTiers } from '@/src/dcdl/lib/tier-db'
import { getRoster, type Kind, type RosterEntry } from './data'
import { TIERS } from './constants'
import type { BoardRow } from '@/src/qgg/tiers'

/**
 * Quantum's own overall Invoker / Titan ranking, on the game's S+…E scale.
 *
 * Saved from the Site Admin's Tier Lists tab into `official_tiers`
 * (entity types `inv_invoker` / `inv_titan`), which wins; the commit hook
 * (pull-tiers.mjs) folds it back into `src/inv/data/quantum-tiers.json` as the
 * fallback. Until Quantum saves one, there is none and the overall board shows
 * our starting ratings for Invokers (our-tiers.json) and the boss-list average
 * for Titans. The per-boss lists are ours for Invokers and the game's for Titans.
 *
 * There is also a second ranking of only the Epics and Rares (`inv_invoker_er` /
 * `inv_titan_er`), shown as its own view on the tier list pages once saved.
 */

export type InvTierType = 'inv_invoker' | 'inv_titan' | 'inv_invoker_er' | 'inv_titan_er'
export type QuantumTier = { id: string; tier: string }

export const invTierType = (kind: Kind): InvTierType => (kind === 'Titan' ? 'inv_titan' : 'inv_invoker')
export const invEpicRareType = (kind: Kind): InvTierType => (kind === 'Titan' ? 'inv_titan_er' : 'inv_invoker_er')

export const isEpicRare = (u: Pick<RosterEntry, 'rarity'>) => u.rarity === 'Epic' || u.rarity === 'Rare'

function readFallback(type: InvTierType): QuantumTier[] {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/inv/data/quantum-tiers.json'), 'utf8'))
    return Array.isArray(j[type]) ? j[type] : []
  } catch {
    return []
  }
}

/** A saved list in rank order (tier '' = unranked), or null while none has been saved. */
async function getSaved(type: InvTierType): Promise<QuantumTier[] | null> {
  const live = await getOfficialTiers(type)
  if (live) {
    return [...live.entries()]
      .sort((a, b) => a[1].position - b[1].position)
      .map(([id, o]) => ({ id, tier: o.tier }))
  }
  const file = readFallback(type)
  return file.length ? file : null
}

/** Quantum's overall ranking, or null while none has been saved. */
export const getQuantumOverall = (kind: Kind) => getSaved(invTierType(kind))

/** Quantum's Epic & Rare ranking as board rows, or null while none has been saved. */
export async function getQuantumEpicRare(kind: Kind): Promise<BoardRow[] | null> {
  const saved = await getSaved(invEpicRareType(kind))
  if (!saved) return null
  const column = new Map(
    getRoster()
      .filter((u) => u.kind === kind && isEpicRare(u))
      .map((u) => [u.slug, (kind === 'Titan' ? u.role : u.class) ?? '']),
  )
  const columns = [...new Set(column.values())]
  return TIERS.map((tier) => ({
    tier,
    groups: columns.map((role) => ({
      role,
      members: saved.filter((q) => q.tier === tier && column.get(q.id) === role).map((q) => q.id),
    })),
  })).filter((r) => r.groups.some((g) => g.members.length))
}

/**
 * Starting tiers for the Epic & Rare board: the Epics and Rares are ordered by Quantum's
 * overall list (then boss-list score) and given tiers in the same proportions the whole
 * roster has, so the best of them start at the top instead of bunched in the low tiers.
 */
function epicRareSeed(kind: Kind, overall: QuantumTier[] | null): Map<string, string> {
  const units = getRoster().filter((u) => u.kind === kind)
  const rank = new Map((overall ?? []).filter((q) => q.tier).map((q, i) => [q.id, i]))
  const pool = units
    .filter(isEpicRare)
    .sort((a, b) =>
      (rank.get(a.slug) ?? 1e9) - (rank.get(b.slug) ?? 1e9) ||
      (b.overall?.score ?? 0) - (a.overall?.score ?? 0) ||
      a.name.localeCompare(b.name),
    )
  const spread = units
    .map((u) => TIERS.indexOf(u.overall?.tier as (typeof TIERS)[number]))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b)
  return new Map(
    pool.map((u, i) => [u.slug, spread.length ? TIERS[spread[Math.floor(((i + 0.5) / pool.length) * spread.length)]] : '']),
  )
}

/** Every unit of a tier editor board: Quantum's tier if saved, else its starting tier. */
export async function invTierCatalog(type: InvTierType) {
  const kind: Kind = type.startsWith('inv_titan') ? 'Titan' : 'Invoker'
  const epicRare = type.endsWith('_er')
  const units = getRoster().filter((u) => u.kind === kind && (!epicRare || isEpicRare(u)))
  const quantum = await getSaved(type)
  const seeds = epicRare ? epicRareSeed(kind, await getQuantumOverall(kind)) : null
  const valid = new Set<string>(TIERS)
  const saved = new Map((quantum ?? []).map((q, i) => [q.id, { tier: q.tier, pos: i }]))
  const order = new Map([...(seeds?.keys() ?? [])].map((id, i) => [id, i]))
  const items = units
    .map((u) => {
      const s = saved.get(u.slug)
      const seed = seeds ? seeds.get(u.slug) ?? '' : u.overall?.tier && valid.has(u.overall.tier) ? u.overall.tier : ''
      return {
        id: u.slug,
        name: u.name,
        img: u.portrait,
        group: (kind === 'Titan' ? u.role : u.class) ?? '',
        tier: s ? s.tier : seed,
        pos: s?.pos ?? Number.MAX_SAFE_INTEGER,
        seedPos: order.get(u.slug) ?? 0,
        score: u.overall?.score ?? 0,
      }
    })
    .sort((a, b) => a.pos - b.pos || a.seedPos - b.seedPos || b.score - a.score || a.name.localeCompare(b.name))
    .map(({ pos: _pos, seedPos: _seedPos, score: _score, ...item }) => item)
  return { items, status: quantum ? ('saved' as const) : ('draft' as const) }
}
