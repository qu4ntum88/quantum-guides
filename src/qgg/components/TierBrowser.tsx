'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import FilterBar from '@/src/dcdl/components/FilterBar'
import { useFacetFilters, type FacetFilter, type Facets } from '../useFacetFilters'
import ViewToggle, { useViewMode, CONTROL_INPUT } from '@/src/dcdl/components/tier/ViewToggle'
import QTile, { type TileEntity } from './QTile'
import UnitPreviewModal from './UnitPreviewModal'
import { RARITY_ORDER, TIER_COLORS, type BoardRow } from '../tiers'

export interface BrowserEntity extends TileEntity {
  /** The board column this entity sits in (class / archetype / role). */
  group: string | null
  /** Filterable values by filter key, e.g. { element: 'Fire', faction: 'Magi' }; kit filters
   *  (src/qgg/kit-filters.ts) take a list. */
  facets: Facets
  /** Extra words that count as a search match (effects, titles…). */
  search?: string
}

export type BrowserFilter = FacetFilter

/** One of several tier lists over the same units (Godforge: overall, PvP, each dungeon),
 *  switched in place and mirrored to `?list=`. */
export interface BrowserList {
  id: string
  label: string
  /** Buttons are grouped by this (General, Ascension Dungeons…). */
  group: string
  title: string
  blurb?: string
  rows: BoardRow[]
  /** Unsaved draft, only ever passed in development. */
  draft?: boolean
}

type Sort = 'tier' | 'name' | 'rarity'

/**
 * The tier list / database page shared by every game except DC: Dark Legion: a tier
 * board (tier rows × class columns) or a filterable grid, in a Quantum-branded frame.
 * Filters dim non-matches on the board and remove them in the grid. The game's look
 * comes from the `data-world` wrapper (see src/qgg/worlds.css).
 */
export default function TierBrowser({
  entities,
  rows,
  tierOrder,
  columns,
  filters,
  icons,
  storageKey,
  boardTitle,
  boardNote,
  listNav,
  lists,
  soonLists = [],
  unrankedLabel = 'Not ranked yet',
  searchPlaceholder = 'Search…',
  subset,
}: {
  entities: BrowserEntity[]
  rows: BoardRow[]
  tierOrder: readonly string[]
  columns: { key: string; label: string; icon?: string | null }[]
  filters: BrowserFilter[]
  icons: Record<string, string>
  storageKey: string
  boardTitle: string
  boardNote?: string | null
  listNav?: { label: string; items: { href: string; label: string; active: boolean }[] }
  lists?: BrowserList[]
  /** Lists announced but not ranked yet: shown greyed out. */
  soonLists?: { label: string; group: string }[]
  unrankedLabel?: string
  searchPlaceholder?: string
  /** A second board over some of the entities, as its own view (Invokers' Epics & Rares). */
  subset?: { label: string; title: string; ids: string[]; rows: BoardRow[] }
}) {
  const [view, setView] = useViewMode(storageKey, !!subset)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('tier')
  const { groups, pills, matches: facetMatch, active: facetActive } = useFacetFilters(filters, { icons })

  // Which list is on the board: ?list=<id> preselects it, and switching keeps the URL in step.
  const [listId, setListId] = useState(lists?.[0]?.id ?? '')
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('list')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after mount
    if (want && lists?.some((l) => l.id === want)) setListId(want)
  }, [lists])
  const pickList = (id: string) => {
    setListId(id)
    const p = new URLSearchParams(window.location.search)
    if (id === lists?.[0]?.id) p.delete('list')
    else p.set('list', id)
    const qs = p.toString()
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash)
  }
  const list = lists?.find((l) => l.id === listId)
  const onSubset = view === 'epic-rare' && !!subset
  const boardRows = onSubset ? subset.rows : list?.rows ?? rows
  const title = onSubset ? subset.title : list?.title ?? boardTitle
  const listGroups = lists ? [...new Set([...lists.map((l) => l.group), ...soonLists.map((l) => l.group)])] : []

  const byId = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities])

  // Lightweight preview modal for units without a written guide yet (?preview=<id>).
  const [previewEntity, setPreviewEntity] = useState<TileEntity | null>(null)
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('preview')
    if (!want) return
    const found = byId.get(want)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after mount
    if (found?.preview) setPreviewEntity(found)
  }, [byId])
  const openPreview = (e: TileEntity) => {
    setPreviewEntity(e)
    const p = new URLSearchParams(window.location.search)
    p.set('preview', e.id)
    window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}${window.location.hash}`)
  }
  const closePreview = () => {
    setPreviewEntity(null)
    const p = new URLSearchParams(window.location.search)
    if (!p.has('preview')) return
    p.delete('preview')
    const qs = p.toString()
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash)
  }
  const tierOf = useMemo(() => {
    const m = new Map<string, string>()
    for (const r of boardRows) for (const g of r.groups) for (const id of g.members) m.set(id, r.tier)
    return m
  }, [boardRows])
  const tierRank = (t: string | undefined) => {
    const i = t ? tierOrder.indexOf(t) : -1
    return i < 0 ? tierOrder.length : i
  }

  const q = query.trim().toLowerCase()
  const active = facetActive || q.length > 0
  const matches = (e: BrowserEntity) =>
    facetMatch(e.facets) && (!q || e.name.toLowerCase().includes(q) || (e.search ?? '').toLowerCase().includes(q))

  const pool = useMemo(() => {
    if (!onSubset) return entities
    const ids = new Set(subset.ids)
    return entities.filter((e) => ids.has(e.id))
  }, [entities, onSubset, subset])
  const unranked = pool.filter((e) => !tierOf.has(e.id))
  const matchCount = pool.filter(matches).length
  const shown = entities
    .filter(matches)
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'rarity'
          ? RARITY_ORDER.indexOf(a.rarity ?? '') - RARITY_ORDER.indexOf(b.rarity ?? '') || a.name.localeCompare(b.name)
          : tierRank(tierOf.get(a.id)) - tierRank(tierOf.get(b.id)) || a.name.localeCompare(b.name),
    )
  const orderedRows = [...boardRows].sort((a, b) => tierRank(a.tier) - tierRank(b.tier))

  return (
    <div className="qtb">
      {listNav && (
        <nav className="qtb-lists" aria-label={listNav.label}>
          <span className="qtb-lists-label">{listNav.label}</span>
          {listNav.items.map((it) => (
            <Link prefetch={false} key={it.href} href={it.href} className={`qtb-list${it.active ? ' is-on' : ''}`} aria-current={it.active ? 'page' : undefined}>
              {it.label}
            </Link>
          ))}
        </nav>
      )}

      {lists && lists.length > 1 && (
        <div className="qtb-listset">
          {listGroups.map((g) => (
            <nav key={g} className="qtb-lists" aria-label={g}>
              <span className="qtb-lists-label">{g}</span>
              {lists.filter((l) => l.group === g).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`qtb-list${l.id === listId ? ' is-on' : ''}`}
                  aria-pressed={l.id === listId}
                  onClick={() => pickList(l.id)}
                >
                  {l.label}
                  {l.draft && <small className="qtb-list-draft">draft</small>}
                </button>
              ))}
              {soonLists.filter((l) => l.group === g).map((l) => (
                <span key={l.label} className="qtb-list is-soon" title="Coming soon">
                  {l.label} <small>soon</small>
                </span>
              ))}
            </nav>
          ))}
          {list?.blurb && (
            <p className="qtb-list-blurb">
              {list.draft && <strong>Draft, not public: </strong>}
              {list.blurb}
            </p>
          )}
        </div>
      )}

      <div className="qtb-controls">
        <ViewToggle view={view} onChange={setView} extra={subset && { value: 'epic-rare', label: subset.label }} />
        <input
          type="search"
          className="qtb-search"
          placeholder={searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={CONTROL_INPUT}
          aria-label="Search"
        />
        {view === 'grid' && (
          <select className="qtb-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
            <option value="tier">Sort: Tier</option>
            <option value="rarity">Sort: Rarity</option>
            <option value="name">Sort: Name</option>
          </select>
        )}
      </div>

      {filters.length > 0 && (
        <FilterBar
          groups={groups}
          pills={pills}
          after={active ? <span className="qtb-count">{matchCount} of {pool.length} match</span> : undefined}
        />
      )}

      <section className="qtb-frame" aria-label={title}>
        <span className="q-corner q-corner--tl" aria-hidden="true" />
        <span className="q-corner q-corner--tr" aria-hidden="true" />
        <span className="q-corner q-corner--bl" aria-hidden="true" />
        <span className="q-corner q-corner--br" aria-hidden="true" />
        <header className="qtb-head">
          <img src="/images/site/Q GOLD ICON.png" alt="" className="qtb-head-q" />
          <span className="qtb-head-title">{title}</span>
          {boardNote && <span className="qtb-head-note">{boardNote}</span>}
        </header>
        <div className="qtb-ornament" aria-hidden="true" />

        {view !== 'grid' ? (
          <div className="qtb-board" style={{ '--cols': columns.length } as React.CSSProperties}>
            <div className="qtb-colhead">
              <span />
              {columns.map((c) => (
                <span key={c.key} className="qtb-col">
                  {c.icon && <img src={c.icon} alt="" />}
                  {c.label}
                </span>
              ))}
            </div>
            {orderedRows.map((r) => (
              <div key={r.tier} className="qtb-row" style={{ '--tier': TIER_COLORS[r.tier] ?? '#666' } as React.CSSProperties}>
                <span className="q-tierlabel" style={{ '--tier-color': TIER_COLORS[r.tier] ?? '#666' } as React.CSSProperties}>
                  <span className={`q-tierlabel-letter${r.tier.length > 2 ? ' is-long' : ''}`}>{r.tier}</span>
                </span>
                {columns.map((c) => {
                  const members = r.groups.find((g) => g.role === c.key)?.members ?? []
                  return (
                    <div key={c.key} className={`qtb-cell${members.length ? '' : ' is-empty'}`}>
                      {members.length > 0 && (
                        <span className="qtb-cell-label">
                          {c.icon && <img src={c.icon} alt="" />}
                          {c.label}
                        </span>
                      )}
                      {members.map((id) => {
                        const e = byId.get(id)
                        return e ? <QTile key={id} e={e} size="sm" dimmed={active && !matches(e)} onPreview={openPreview} /> : null
                      })}
                    </div>
                  )
                })}
              </div>
            ))}
            {unranked.length > 0 && (
              <div className="qtb-row qtb-row--unranked">
                <span className="q-tierlabel q-tierlabel--none">
                  <span className="q-tierlabel-letter is-word">{unrankedLabel}</span>
                </span>
                <div className="qtb-cell qtb-cell--wide">
                  {unranked.map((e) => (
                    <QTile key={e.id} e={e} size="sm" dimmed={active && !matches(e)} onPreview={openPreview} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="qtb-grid">
            {shown.map((e) => (
              <QTile key={e.id} e={e} tier={tierOf.get(e.id) ?? null} onPreview={openPreview} />
            ))}
            {shown.length === 0 && <p className="qtb-empty">Nothing matches those filters. Clear one to see more.</p>}
          </div>
        )}
      </section>
      <UnitPreviewModal
        entity={previewEntity}
        tier={previewEntity ? (tierOf.get(previewEntity.id) ?? null) : null}
        onClose={closePreview}
      />
    </div>
  )
}
