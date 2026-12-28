import draftFile from '@/src/vh/data/rankings-draft.json'
import savedFile from '@/src/vh/data/rankings.json'
import { getOfficialTiersByPrefix } from '@/src/dcdl/lib/tier-db'
import { QUANTUM_TIERS } from '@/src/qgg/tiers'
import { VH_RANK_CATEGORIES, type VhRankCategory } from './ranking-categories'

// Void Hunters rankings per use, read the same way as Godforge's (src/gf/lib/rankings.ts):
// saved rows in `official_tiers`, else src/vh/data/rankings.json (scripts/pull-tiers.mjs) when
// Supabase can't be reached, else the draft, which pages show only in `next dev`.

export interface VhBoard {
  cat: VhRankCategory
  status: 'saved' | 'draft'
  /** Hunter ids in rank order, with their tier ('' = unranked). */
  entries: { id: string; tier: string }[]
}

type Entries = VhBoard['entries']
const VALID = new Set<string>(QUANTUM_TIERS)

export function vhDraftBoard(catId: string): Entries {
  const tiers = (draftFile.boards as Record<string, Record<string, string[]>>)[catId]
  return tiers ? QUANTUM_TIERS.flatMap((t) => (tiers[t] ?? []).map((id) => ({ id, tier: t }))) : []
}

/** Saved boards by category id. */
export async function vhSavedBoards(): Promise<Map<string, Entries>> {
  const live = await getOfficialTiersByPrefix('vh_hunter_')
  const out = new Map<string, Entries>()
  for (const c of VH_RANK_CATEGORIES) {
    const rows = live?.get(c.type)
    if (rows?.size) {
      out.set(c.id, [...rows].sort((a, b) => a[1].position - b[1].position).map(([id, o]) => ({ id, tier: VALID.has(o.tier) ? o.tier : '' })))
    } else if (!live) {
      const file = (savedFile as Record<string, Entries>)[c.type]
      if (file?.length) out.set(c.id, file)
    }
  }
  return out
}

/** The per-use boards the pages may show. */
export async function getVhBoards({ drafts = process.env.NODE_ENV !== 'production' } = {}): Promise<VhBoard[]> {
  const saved = await vhSavedBoards()
  return VH_RANK_CATEGORIES.flatMap((cat): VhBoard[] => {
    const s = saved.get(cat.id)
    if (s) return [{ cat, status: 'saved', entries: s }]
    return drafts ? [{ cat, status: 'draft', entries: vhDraftBoard(cat.id) }] : []
  })
}
