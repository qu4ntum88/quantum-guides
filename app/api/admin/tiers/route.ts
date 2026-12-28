import { NextRequest, NextResponse } from 'next/server'
import { revalidateSite } from '@/src/lib/revalidate-site'
import { supabaseAdmin } from '@/src/lib/supabase'
import { requireRole } from '@/src/lib/roles-server'
import { getCatalog, TIERS, type OfficialType } from '@/src/dcdl/lib/tier-db'
import { QUANTUM_TIERS } from '@/src/qgg/tiers'
import { getGfTieredRoster } from '@/src/gf/lib/heroes'
import { isGfRankType, gfRankByType } from '@/src/gf/lib/ranking-categories'
import { gfAverageBoard, gfDraftBoard, gfOverallSaved, gfSavedBoards } from '@/src/gf/lib/rankings'
import { getVhTieredRoster } from '@/src/vh/lib/hunters'
import { vhRankByType } from '@/src/vh/lib/ranking-categories'
import { vhDraftBoard, vhSavedBoards } from '@/src/vh/lib/rankings'
import { invTierCatalog, type InvTierType } from '@/src/inv/lib/quantum-tiers'
import { TIERS as INV_TIERS } from '@/src/inv/lib/constants'

/**
 * The official (Quantum's) tier list, editable from the live site.
 *
 * Saving writes every ranked item into `official_tiers`, which the public pages
 * prefer over heros.json / legacy.json once it has rows. Tier movement arrows
 * work the same way as the local panel: when an item moves between two real
 * tiers, its old tier is recorded as `previous_tier`.
 *
 * Also serves Godforge heroes (`gf_hero`) and Void Hunters hunters (`vh_hunter`), which use
 * Quantum's S…F tiers instead of DC: Dark Legion's S+…D, and Invokers / Titans
 * (`inv_invoker` / `inv_titan`) on the game's own S+…E scale, seeded from the
 * boss-list average until first saved, plus a second board of only their Epics and Rares
 * (`inv_invoker_er` / `inv_titan_er`).
 */

async function guard() {
  return (await requireRole('admin')) ? null : NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

const TYPES: OfficialType[] = ['champion', 'legacy', 'gf_hero', 'vh_hunter', 'inv_invoker', 'inv_titan', 'inv_invoker_er', 'inv_titan_er']

function parseType(v: string | null): OfficialType {
  return TYPES.includes(v as OfficialType) || (v && (isGfRankType(v) || vhRankByType(v))) ? (v as OfficialType) : 'champion'
}

const isInvType = (t: OfficialType): t is InvTierType => t.startsWith('inv_')

const tiersFor = (type: OfficialType): readonly string[] =>
  type.startsWith('gf_hero') || type.startsWith('vh_hunter') ? QUANTUM_TIERS : isInvType(type) ? INV_TIERS : TIERS

type CatalogRow = { id: string; name: string; img: string | null; group: string; tier: string }

/**
 * Godforge boards: the overall list, or one per use (PvP, each dungeon). `forEditor` opens an
 * unsaved board on its draft (src/gf/data/rankings-draft.json; for the overall list, the average
 * of the other boards, which `average` also forces for a saved one); otherwise an unsaved per-use
 * board counts as empty and the overall list as what the site shows (the rarity seed), so the
 * first save records no movement arrows against a draft nobody published.
 */
async function gfCatalog(type: OfficialType, forEditor: boolean, average = false): Promise<{ items: CatalogRow[]; status: 'saved' | 'draft' }> {
  const roster = await getGfTieredRoster()
  const row = (h: (typeof roster)[number], tier: string): CatalogRow => ({ id: h.id, name: h.name, img: h.portrait || h.fullArt, group: h.archetype ?? '', tier })
  const cat = gfRankByType(type)!
  let board: { id: string; tier: string }[] | null = null
  let status: 'saved' | 'draft' = 'saved'
  if (type === 'gf_hero') {
    const saved = await gfOverallSaved()
    if (!forEditor || (saved && !average)) return { items: roster.map((h) => row(h, h.tier ?? '')), status }
    board = await gfAverageBoard()
    if (!saved) status = 'draft'
  } else board = (await gfSavedBoards()).get(cat.id) ?? null
  if (!board) {
    status = 'draft'
    board = forEditor ? gfDraftBoard(cat.id) ?? [] : []
  }
  const pos = new Map(board.map((e, i) => [e.id, i]))
  const tier = new Map(board.map((e) => [e.id, e.tier]))
  const items = [...roster]
    .sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9))
    .map((h) => row(h, tier.get(h.id) ?? ''))
  return { items, status }
}

const vhRow = (h: Awaited<ReturnType<typeof getVhTieredRoster>>[number], tier: string): CatalogRow => ({ id: h.id, name: h.name, img: h.portrait, group: h.class?.[0] ?? '', tier })

/** Void Hunters per-use boards: an unsaved one opens on its draft in the editor and counts as empty otherwise. */
async function vhCatalog(type: OfficialType, forEditor: boolean): Promise<{ items: CatalogRow[]; status: 'saved' | 'draft' }> {
  const cat = vhRankByType(type)!
  const saved = (await vhSavedBoards()).get(cat.id)
  const board = saved ?? (forEditor ? vhDraftBoard(cat.id) : [])
  const pos = new Map(board.map((e, i) => [e.id, i]))
  const tier = new Map(board.map((e) => [e.id, e.tier]))
  const items = [...(await getVhTieredRoster())]
    .sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9))
    .map((h) => vhRow(h, tier.get(h.id) ?? ''))
  return { items, status: saved ? 'saved' : 'draft' }
}

/** Every rankable item with its current tier, in rank order. */
async function catalogFor(type: OfficialType, forEditor = false): Promise<CatalogRow[]> {
  if (isGfRankType(type)) return (await gfCatalog(type, forEditor)).items
  if (isInvType(type)) return (await invTierCatalog(type)).items
  if (vhRankByType(type)) return (await vhCatalog(type, forEditor)).items
  if (type === 'vh_hunter') {
    return (await getVhTieredRoster()).map((h) => vhRow(h, h.tier ?? ''))
  }
  return type === 'champion' || type === 'legacy' ? getCatalog(type) : []
}

// The table's entity_type CHECK only allows champion/legacy until it is widened (docs/CREATOR-PROGRAM.md).
function saveError(message: string) {
  return /entity_type_check/.test(message)
    ? 'Saving this game needs a one-time database update first: widen official_tiers.entity_type (see docs/CREATOR-PROGRAM.md).'
    : message
}

// GET ?type=champion|legacy|gf_hero|gf_hero_<board>|vh_hunter[_<board>]|inv_invoker[_er]|inv_titan[_er] — the catalog with current tiers, for the editor.
export async function GET(req: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  const type = parseType(req.nextUrl.searchParams.get('type'))
  if (isGfRankType(type)) {
    const { items, status } = await gfCatalog(type, true, req.nextUrl.searchParams.get('average') === '1')
    return NextResponse.json({ items, tiers: tiersFor(type), status })
  }
  if (vhRankByType(type)) {
    const { items, status } = await vhCatalog(type, true)
    return NextResponse.json({ items, tiers: tiersFor(type), status })
  }
  if (isInvType(type)) {
    const { items, status } = await invTierCatalog(type)
    // Only the Epic & Rare boards stay off the site until first saved.
    return NextResponse.json({ items, tiers: tiersFor(type), ...(type.endsWith('_er') ? { status } : {}) })
  }
  return NextResponse.json({ items: await catalogFor(type), tiers: tiersFor(type) })
}

// PATCH — save the whole assignment for one entity type.
export async function PATCH(req: NextRequest) {
  const denied = await guard()
  if (denied) return denied

  const b = await req.json().catch(() => ({}))
  const type = parseType(b.entityType ?? null)
  const assignments = Array.isArray(b.assignments) ? b.assignments : []
  if (assignments.length === 0) {
    return NextResponse.json({ error: 'Nothing to save' }, { status: 400 })
  }

  // Current effective tiers — Supabase rows if they exist, otherwise the JSON —
  // so the first on-site save still produces correct movement arrows.
  const current = new Map((await catalogFor(type)).map((c) => [c.id, c.tier ?? '']))
  const VALID_TIERS = new Set<string>(tiersFor(type))
  const { data: existingRows } = await supabaseAdmin
    .from('official_tiers')
    .select('entity_id, previous_tier')
    .eq('entity_type', type)
  const existingPrev = new Map((existingRows ?? []).map((r) => [r.entity_id as string, (r.previous_tier as string | null) ?? null]))

  const now = new Date().toISOString()
  const rows = assignments.flatMap((a: { id?: unknown; tier?: unknown }, index: number) => {
    const id = String(a.id ?? '')
    if (!id) return []
    const tier = String(a.tier ?? '')
    if (tier && !VALID_TIERS.has(tier)) return []
    const oldTier = current.get(id) ?? ''
    // Moving between two real tiers records the move; anything else keeps
    // whatever arrow was already there.
    const previous = tier && oldTier && tier !== oldTier ? oldTier : (existingPrev.get(id) ?? null)
    return [{
      entity_type: type,
      entity_id: id,
      tier,
      previous_tier: previous,
      position: index,
      updated_at: now,
    }]
  })

  const { error } = await supabaseAdmin
    .from('official_tiers')
    .upsert(rows, { onConflict: 'entity_type,entity_id' })
  if (error) return NextResponse.json({ error: saveError(error.message) }, { status: 500 })

  revalidateSite()
  return NextResponse.json({ success: true, saved: rows.length })
}

// DELETE ?type= — clear the tier-movement arrows (same as the local panel's reset).
export async function DELETE(req: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  const type = parseType(req.nextUrl.searchParams.get('type'))
  const { error } = await supabaseAdmin
    .from('official_tiers')
    .update({ previous_tier: null })
    .eq('entity_type', type)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidateSite()
  return NextResponse.json({ success: true })
}
