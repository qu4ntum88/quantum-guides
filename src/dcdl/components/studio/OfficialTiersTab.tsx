'use client'

import { useEffect, useState } from 'react'
import TierListEditor, { TIERS, type EditorItem, type TierAssignment } from '@/src/dcdl/components/tier/TierListEditor'
import ExportTierListButton from '@/src/dcdl/components/tier/ExportTierListButton'
import { btn, btnDanger, btnQuiet, gold, hint } from '@/src/dcdl/components/admin/editor-ui'
import { GF_RANK_CATEGORIES, gfRankByType } from '@/src/gf/lib/ranking-categories'
import { VH_RANK_CATEGORIES, vhRankByType } from '@/src/vh/lib/ranking-categories'

/**
 * The official Quantum tier lists, edited from the live site.
 *
 * This is the same board the local admin panel has always had, but saving
 * writes to Supabase instead of heros.json, so it works from any device. The
 * JSON files stay in place as the fallback — run `node scripts/pull-tiers.mjs`
 * before committing to fold live tiers back into them.
 */

export type OfficialEntityType = 'champion' | 'legacy' | 'gf_hero' | `gf_hero_${string}` | 'vh_hunter' | `vh_hunter_${string}` | 'inv_invoker' | 'inv_titan' | 'inv_invoker_er' | 'inv_titan_er'
type EntityType = OfficialEntityType

const TYPES: { id: EntityType; label: string; title: string; unranked: string }[] = [
  { id: 'champion', label: 'DCDL Champions', title: "Quantum's Champion Tier List", unranked: 'Unranked champions' },
  { id: 'legacy', label: 'DCDL Legacy Pieces', title: "Quantum's Legacy Piece Tier List", unranked: 'Unranked legacy pieces' },
  { id: 'gf_hero', label: 'Godforge Heroes', title: "Quantum's Godforge Tier List", unranked: 'Unranked heroes' },
  { id: 'vh_hunter', label: 'Void Hunters', title: "Quantum's Void Hunters Tier List", unranked: 'Unranked hunters' },
  { id: 'inv_invoker', label: 'Invokers', title: "Quantum's Invoker Tier List", unranked: 'Unranked Invokers' },
  { id: 'inv_titan', label: 'Titans', title: "Quantum's Titan Tier List", unranked: 'Unranked Titans' },
  { id: 'inv_invoker_er', label: 'Epic & Rare Invokers', title: "Quantum's Epic & Rare Invoker Tier List", unranked: 'Unranked Epics and Rares' },
  { id: 'inv_titan_er', label: 'Epic & Rare Titans', title: "Quantum's Epic & Rare Titan Tier List", unranked: 'Unranked Epics and Rares' },
  // Godforge per-use boards (PvP, each dungeon), shown only in the Site Admin's Godforge tab.
  ...GF_RANK_CATEGORIES.filter((c) => c.type !== 'gf_hero').map((c) => ({
    id: c.type as EntityType,
    label: c.soon ? `${c.label} (soon)` : c.label,
    title: `Quantum's Godforge Tier List: ${c.label}`,
    unranked: 'Unranked heroes',
  })),
  // Void Hunters per-use boards, shown only in the Site Admin's Void Hunters tab.
  ...VH_RANK_CATEGORIES.map((c) => ({
    id: c.type as EntityType,
    label: c.label,
    title: `Quantum's Void Hunters Tier List: ${c.label}`,
    unranked: 'Unranked hunters',
  })),
]

/** Godforge board ids, for the Site Admin's Godforge tab (overall first). */
export const GF_BOARD_TYPES = GF_RANK_CATEGORIES.map((c) => c.type as OfficialEntityType)
export const VH_BOARD_TYPES: OfficialEntityType[] = ['vh_hunter', ...VH_RANK_CATEGORIES.map((c) => c.type)]
type CatalogItem = EditorItem & { tier: string }

/** `types` limits the board to one game's lists (the Site Admin's per-game tab); the Studio shows them all. */
export default function OfficialTiersTab({ setStatus, types }: { setStatus: (s: string) => void; types?: EntityType[] }) {
  // The Studio (no `types`) keeps to the main lists; the Godforge boards live in the Site Admin.
  const shown = types ? TYPES.filter((t) => types.includes(t.id)) : TYPES.filter((t) => !t.id.startsWith('gf_hero_') && !t.id.startsWith('vh_hunter_'))
  const [type, setType] = useState<EntityType>(shown[0].id)
  const [items, setItems] = useState<CatalogItem[]>([])
  const [tiers, setTiers] = useState<readonly string[]>(TIERS)
  const [assign, setAssign] = useState<TierAssignment>({})
  const [saved, setSaved] = useState<TierAssignment>({})
  const [savedOrder, setSavedOrder] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [status, setBoardStatus] = useState<'saved' | 'draft' | null>(null)

  // Loads the board for the selected type. Switching type flips `loading` in
  // the click handler, so nothing sets state synchronously inside the effect.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const res = await fetch(`/api/admin/tiers?type=${type}`)
      const body: { items: CatalogItem[]; tiers: string[]; status?: 'saved' | 'draft' } = res.ok ? await res.json() : { items: [], tiers: [...TIERS] }
      const catalog = body.items
      if (cancelled) return
      setItems(catalog)
      setTiers(body.tiers)
      setBoardStatus(body.status ?? null)
      const a = Object.fromEntries(catalog.map((c) => [c.id, c.tier ?? '']))
      setAssign(a)
      setSaved(a)
      setSavedOrder(catalog.map((c) => c.id))
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [type])

  const orderChanged = items.length > 0 && items.map((i) => i.id).join('|') !== savedOrder.join('|')
  const dirty = orderChanged || items.some((i) => (assign[i.id] ?? '') !== (saved[i.id] ?? ''))
  const rankedCount = items.filter((i) => assign[i.id]).length
  const meta = TYPES.find((t) => t.id === type)!
  const gf = gfRankByType(type)
  const vh = vhRankByType(type)
  // A draft board saved unchanged still needs one click to publish it.
  const canSave = dirty || status === 'draft'

  async function save() {
    setSaving(true); setStatus('')
    const res = await fetch('/api/admin/tiers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityType: type,
        assignments: items.map((i) => ({ id: i.id, tier: assign[i.id] ?? '' })),
      }),
    })
    const json = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { setStatus(json.error ?? 'Save failed.'); return }
    setSaved({ ...assign })
    setSavedOrder(items.map((i) => i.id))
    setBoardStatus('saved')
    setStatus('Saved. The live tier list updates within about a minute.')
  }

  // Overall Godforge list: refill the board from the average of the other boards (saved where
  // saved, else their drafts). Nothing is saved until Save.
  async function fillAverage() {
    if (!confirm('Replace this board with each hero’s average tier across the PvP and dungeon lists? Nothing is saved until you press Save.')) return
    const res = await fetch('/api/admin/tiers?type=gf_hero&average=1')
    if (!res.ok) { setStatus('Could not load the average.'); return }
    const body: { items: CatalogItem[] } = await res.json()
    setItems(body.items)
    setAssign(Object.fromEntries(body.items.map((c) => [c.id, c.tier ?? ''])))
    setStatus('Board filled from the average of the other lists. Adjust it, then save.')
  }

  async function clearArrows() {
    if (!confirm('Clear the tier-movement arrows for every item in this list?')) return
    const res = await fetch(`/api/admin/tiers?type=${type}`, { method: 'DELETE' })
    setStatus(res.ok ? 'Movement arrows cleared.' : 'Reset failed.')
  }

  return (
    <div>
      <div style={{ display: shown.length > 1 ? 'flex' : 'none', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {shown.map(({ id: t, label }) => (
          <button key={t} style={{ ...btnQuiet, borderColor: type === t ? gold : 'rgba(255,255,255,0.2)', color: type === t ? gold : '#ccc' }}
            onClick={() => { if (t !== type) { setLoading(true); setType(t) } }}>
            {label}
          </button>
        ))}
      </div>

      <p style={{ ...hint, marginBottom: '1.25rem', lineHeight: 1.6 }}>
        This is the official list on the public tier list page. Saving here takes over from the JSON files; the commit
        hook (<code style={{ color: gold }}>scripts/pull-tiers.mjs</code>) folds these rankings back into the game&apos;s JSON.
        Godforge heroes and Void Hunters hunters you haven&apos;t placed yet start at their rarity tier; Invokers and
        Titans start at their boss-list average, and the public overall list switches to yours on the first save.
      </p>

      {gf && (
        <div style={{ marginBottom: '1.25rem', padding: '0.8rem 1rem', border: `1px solid ${status === 'draft' ? '#b45309' : 'rgba(255,255,255,0.12)'}`, borderRadius: 8 }}>
          <strong style={{ color: gold }}>{gf.label}</strong>
          {gf.boss && <span style={{ color: '#aaa' }}> · {gf.boss}</span>}
          <p style={{ ...hint, margin: '0.35rem 0 0' }}>{gf.blurb}</p>
          {status === 'draft' && (
            <p style={{ ...hint, margin: '0.5rem 0 0', color: '#f59e0b' }}>
              {gf.soon
                ? 'Not ranked yet and not on the site. Rank heroes and save when the boss is out.'
                : gf.id === 'overall'
                  ? 'Draft: each hero’s average tier across the PvP and dungeon boards (your saved ones where saved, else their drafts). The site keeps showing the rarity starting list until you save this one.'
                : 'Draft from the kit scorer (scripts/seed-gf-rankings.mjs): not on the site until you save it. Rarity sets the starting point, and the boss mechanics move heroes up or down.'}
            </p>
          )}
        </div>
      )}

      {vh && (
        <p style={{ ...hint, marginBottom: '1.25rem' }}>
          <strong style={{ color: gold }}>{vh.label}</strong>: {vh.blurb}
          {status === 'draft' && <span style={{ color: '#f59e0b' }}> Draft, not on the site until you press Save and publish.</span>}
        </p>
      )}

      {type.endsWith('_er') && status === 'draft' && (
        <p style={{ ...hint, marginBottom: '1.25rem', color: '#f59e0b' }}>
          Not on the site yet. The starting order comes from the boss-list averages, spread across the tiers. Arrange it,
          then press Save and publish to add the Epics &amp; Rares view to the public tier list page.
        </p>
      )}

      {loading ? <p style={{ color: '#888' }}>Loading…</p> : (
        <TierListEditor
          items={items}
          assign={assign}
          onChange={setAssign}
          onReorder={(next) => setItems(next as CatalogItem[])}
          unrankedLabel={meta.unranked}
          tiers={tiers}
        />
      )}

      <div style={{
        display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center',
        position: 'sticky', bottom: 0, padding: '0.9rem 0', marginTop: '0.5rem',
        background: 'linear-gradient(to top, var(--bg, #0a0a14) 65%, transparent)',
      }}>
        <button style={btn} onClick={save} disabled={saving || !canSave}>
          {saving ? 'Saving…' : status === 'draft' ? 'Save and publish' : dirty ? 'Save Tier List' : 'Saved'}
        </button>
        <ExportTierListButton
          title={meta.title}
          // Previewing the board as it stands right now, saved or not.
          dateLine={`Updated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`}
          tiers={tiers}
          fit={type === 'legacy' || type === 'gf_hero' ? 'contain' : 'cover'}
          items={items.filter((i) => assign[i.id]).map((i) => ({ id: i.id, name: i.name, img: i.img, tier: assign[i.id] }))}
        />
        {type === 'gf_hero' && <button style={btnQuiet} onClick={fillAverage}>Fill from the other lists’ average</button>}
        <button style={btnDanger} onClick={clearArrows}>Clear movement arrows</button>
        <span style={hint}>{rankedCount} ranked</span>
      </div>
    </div>
  )
}
