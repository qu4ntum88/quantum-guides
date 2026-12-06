'use client'

// Every legacy piece in one sortable table under the legacy tier list board. Rows are
// server-rendered (so the list is in the HTML); a piece name opens the pop-up.

import { useMemo, useState } from 'react'
import Link from 'next/link'
import TierBadge from '../TierBadge'
import { useLegacyPopup } from './LegacyPopup'
import { legacyPopupHref } from '../../lib/legacy-links'

export type LegacyTableRow = {
  id: string
  name: string
  image: string | null
  tier: string | null
  rank: string | null
  owner: { id: string; name: string } | null
  classes: string[]
  /** Gear Effects at the top star, e.g. "+48% ATK, +36% Energy Gain Bonus". */
  maxEffects: string | null
  champions: { id: string; name: string }[]
}

type Key = 'name' | 'tier' | 'rank' | 'owner'
const TIERS = ['S+', 'S', 'A+', 'A', 'B', 'C', 'D'] // same order as tier-db.ts (server-only)
const RANKS = ['Mythic', 'Legendary', 'Epic']
const tierIdx = (t: string | null) => { const i = TIERS.indexOf(t ?? ''); return i === -1 ? 99 : i }
const rankIdx = (r: string | null) => { const i = RANKS.indexOf(r ?? ''); return i === -1 ? 99 : i }

export default function LegacyTable({ rows }: { rows: LegacyTableRow[] }) {
  const popup = useLegacyPopup()
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: 'tier', dir: 1 })

  const sorted = useMemo(() => {
    const cmp: Record<Key, (a: LegacyTableRow, b: LegacyTableRow) => number> = {
      name: (a, b) => a.name.localeCompare(b.name),
      tier: (a, b) => tierIdx(a.tier) - tierIdx(b.tier) || rankIdx(a.rank) - rankIdx(b.rank) || a.name.localeCompare(b.name),
      rank: (a, b) => rankIdx(a.rank) - rankIdx(b.rank) || tierIdx(a.tier) - tierIdx(b.tier),
      owner: (a, b) => (a.owner ? 0 : 1) - (b.owner ? 0 : 1) || (a.owner?.name ?? '').localeCompare(b.owner?.name ?? '') || a.name.localeCompare(b.name),
    }
    return [...rows].sort((a, b) => cmp[sort.key](a, b) * sort.dir)
  }, [rows, sort])

  const th = (key: Key, label: string) => (
    <th aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}>
        {label}{sort.key === key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  )

  return (
    <div className="lt-wrap">
      <table className="lt-table">
        <thead>
          <tr>
            {th('name', 'Piece')}
            {th('tier', 'Tier')}
            {th('rank', 'Rarity')}
            {th('owner', 'Unique to')}
            <th>Equippable by</th>
            <th>Gear Effects at 5★ Red</th>
            <th>Recommended for</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id}>
              <td>
                <a
                  href={legacyPopupHref(r.id)}
                  className="lt-piece"
                  onClick={popup ? (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); popup.open(r.id) } : undefined}
                >
                  {r.image && <img src={r.image} alt="" loading="lazy" />}
                  <span>{r.name}</span>
                </a>
              </td>
              <td>{r.tier ? <TierBadge tier={r.tier} /> : <span className="lt-muted">Unranked</span>}</td>
              <td>{r.rank ?? '—'}</td>
              <td>{r.owner ? <Link prefetch={false} href={`/games/dc-dark-legion/heros/${r.owner.id}#legacy`}>{r.owner.name}</Link> : 'Shared'}</td>
              <td>{r.classes.join(', ') || '—'}</td>
              <td>{r.maxEffects ?? '—'}</td>
              <td>
                {r.champions.length === 0 ? '—' : r.champions.map((c, i) => (
                  <span key={c.id}>{i > 0 && ', '}<Link prefetch={false} href={`/games/dc-dark-legion/heros/${c.id}`}>{c.name}</Link></span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
