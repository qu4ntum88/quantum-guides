import draftFile from '@/src/gf/data/rankings-draft.json'
import savedFile from '@/src/gf/data/rankings.json'
import { getOfficialTiers, getOfficialTiersByPrefix } from '@/src/dcdl/lib/tier-db'
import { QUANTUM_TIERS } from '@/src/qgg/tiers'
import { GF_RANK_CATEGORIES, averageBoards, type GfRankCategory } from './ranking-categories'
import { getGfRoster, getGfTieredRoster } from './heroes'

// Quantum's Godforge rankings per use (overall, PvP, each dungeon). Read order per board:
//   1. saved rows in `official_tiers` (Site Admin → Godforge → Tier Lists);
//   2. src/gf/data/rankings.json, which scripts/pull-tiers.mjs folds those rows into
//      (the fallback when Supabase can't be reached);
//   3. the draft in src/gf/data/rankings-draft.json (scripts/seed-gf-rankings.mjs), which is
//      the admin board's starting point and is shown on pages only in `next dev`, marked
//      as a draft. A board nobody has saved is never public.
// The overall board is the original Godforge tier list (src/qgg/game-tiers.ts). Until Quantum
// saves it, the site shows the rarity seed and the admin board opens on the average of the other
// boards (gfAverageBoard), so editing and saving those moves the overall draft with them.

export type GfBoardStatus = 'saved' | 'draft'

export interface GfBoard {
  cat: GfRankCategory
  status: GfBoardStatus
  /** Hero ids in rank order, with their tier ('' = unranked). */
  entries: { id: string; tier: string }[]
}

type DraftDoc = { boards: Record<string, Record<string, string[]>> }
type SavedDoc = Record<string, { id: string; tier: string }[]>

const VALID = new Set<string>(QUANTUM_TIERS)

/** The draft board for a category, in rank order. */
export function gfDraftBoard(catId: string): { id: string; tier: string }[] | null {
  const tiers = (draftFile as DraftDoc).boards[catId]
  if (!tiers) return null
  return QUANTUM_TIERS.flatMap((t) => (tiers[t] ?? []).map((id) => ({ id, tier: t })))
}

/** Saved boards for every category except the overall list (Supabase first, then the pulled file). */
export async function gfSavedBoards(): Promise<Map<string, { id: string; tier: string }[]>> {
  const live = await getOfficialTiersByPrefix('gf_hero_')
  const out = new Map<string, { id: string; tier: string }[]>()
  for (const c of GF_RANK_CATEGORIES) {
    if (c.type === 'gf_hero') continue
    const rows = live?.get(c.type)
    if (rows?.size) {
      out.set(c.id, [...rows].sort((a, b) => a[1].position - b[1].position).map(([id, o]) => ({ id, tier: VALID.has(o.tier) ? o.tier : '' })))
    } else if (!live && (savedFile as SavedDoc)[c.type]?.length) {
      out.set(c.id, (savedFile as SavedDoc)[c.type])
    }
  }
  return out
}

/**
 * The overall list as each hero's average tier across the other boards: the saved board where
 * there is one, else its draft (coming-soon boards count only once saved).
 */
export async function gfAverageBoard(saved?: Map<string, { id: string; tier: string }[]>): Promise<{ id: string; tier: string }[]> {
  const s = saved ?? (await gfSavedBoards())
  const boards = GF_RANK_CATEGORIES.filter((c) => c.id !== 'overall')
    .map((c) => s.get(c.id) ?? (c.soon ? null : gfDraftBoard(c.id)))
    .filter((b): b is { id: string; tier: string }[] => !!b)
  return averageBoards(boards, getGfRoster().map((h) => h.id)).map(({ id, tier }) => ({ id, tier }))
}

/** True once Quantum has saved the overall list (or it is in heroes.json); else it shows the rarity seed. */
export async function gfOverallSaved(): Promise<boolean> {
  if (await getOfficialTiers('gf_hero')) return true
  return getGfRoster().some((h) => (h as { tier?: string }).tier)
}

/**
 * Every board the pages may show, in category order. Unsaved boards are left out unless
 * `drafts` is on (default: only in development). Coming-soon categories are left out until saved.
 */
export async function getGfBoards({ drafts = process.env.NODE_ENV !== 'production' } = {}): Promise<GfBoard[]> {
  const [saved, overall, overallSaved] = await Promise.all([gfSavedBoards(), getGfTieredRoster(), gfOverallSaved()])
  const boards: GfBoard[] = []
  for (const cat of GF_RANK_CATEGORIES) {
    // A coming-soon board shows once Quantum saves one (his save is the go-ahead).
    if (cat.soon && !saved.has(cat.id)) continue
    if (cat.id === 'overall') {
      // In dev, an unsaved overall list previews as the average of the others; the live site
      // keeps the rarity seed until it is saved.
      if (!overallSaved && drafts) boards.push({ cat, status: 'draft', entries: await gfAverageBoard(saved) })
      else boards.push({ cat, status: 'saved', entries: overall.map((h) => ({ id: h.id, tier: h.tier ?? '' })) })
      continue
    }
    const s = saved.get(cat.id)
    if (s) boards.push({ cat, status: 'saved', entries: s })
    else if (drafts) {
      const d = gfDraftBoard(cat.id)
      if (d) boards.push({ cat, status: 'draft', entries: d })
    }
  }
  return boards
}

/** Categories that are announced as coming soon on the public pages. */
export const gfComingSoon = (boards: GfBoard[]) =>
  GF_RANK_CATEGORIES.filter((c) => c.soon && !c.quiet && !boards.some((b) => b.cat.id === c.id))
