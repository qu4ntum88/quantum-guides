'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { FilterGroup, FilterPill } from '@/src/dcdl/components/FilterBar'
import { kitHas } from './kit-filters'
import './kit-filters.css'

/**
 * One filter group in a FilterBar. Plain filters (rarity, element…) match a unit whose single
 * facet value is any of the picks. Kit filters (`kit: true`) read a list of values per unit
 * and need every pick; they can also narrow by target (`scopes`) and, for Godforge, show
 * merged effect ranks with an "exact rank" switch (`exactOptions`).
 */
export interface FacetFilter {
  key: string
  label: string
  /** URL param that preselects it (?element=Fire). */
  param: string
  options: string[]
  kit?: boolean
  exactOptions?: string[]
  scopes?: readonly { value: string; label: string }[]
  note?: string
}

export type Facets = Record<string, string | string[] | null | undefined>

const SCOPE_SUFFIX = '_on'
const EXACT_SUFFIX = '_rank'

export function useFacetFilters(
  filters: FacetFilter[],
  { icons = {}, chipClass = 'qtb-chip', renderChip }: {
    icons?: Record<string, string>
    chipClass?: string
    /** Custom chip for plain filters (DCDL keeps its own buttons). */
    renderChip?: (f: FacetFilter, v: string, on: boolean, toggle: () => void) => ReactNode
  } = {},
) {
  const empty = () => Object.fromEntries(filters.map((f) => [f.key, [] as string[]]))
  const [selected, setSelected] = useState<Record<string, string[]>>(empty)
  const [scope, setScope] = useState<Record<string, string>>({})
  const [exact, setExact] = useState<Record<string, boolean>>({})
  const [loaded, setLoaded] = useState(false)

  // Read the URL once after mount (?debuff=DEF%20Down&debuff_on=aoe).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const ex: Record<string, boolean> = {}
    const sc: Record<string, string> = {}
    const sel: Record<string, string[]> = {}
    for (const f of filters) {
      ex[f.key] = !!f.exactOptions && p.get(f.param + EXACT_SUFFIX) === 'exact'
      const opts = ex[f.key] ? f.exactOptions! : f.options
      sel[f.key] = p.getAll(f.param).flatMap((v) => v.split(',')).filter((v) => opts.includes(v))
      const s = p.get(f.param + SCOPE_SUFFIX)
      if (s && f.scopes?.some((o) => o.value === s)) sc[f.key] = s
    }
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the URL after mount */
    setSelected(sel)
    setScope(sc)
    setExact(ex)
    setLoaded(true)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [filters])

  // Keep the URL in step so a filtered view can be shared or linked from a guide.
  useEffect(() => {
    if (!loaded) return
    const p = new URLSearchParams(window.location.search)
    for (const f of filters) {
      p.delete(f.param)
      p.delete(f.param + SCOPE_SUFFIX)
      p.delete(f.param + EXACT_SUFFIX)
      const vals = selected[f.key] ?? []
      if (vals.length) p.set(f.param, vals.join(','))
      if (vals.length && scope[f.key]) p.set(f.param + SCOPE_SUFFIX, scope[f.key])
      if (exact[f.key]) p.set(f.param + EXACT_SUFFIX, 'exact')
    }
    const qs = p.toString()
    const url = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash
    if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(null, '', url)
  }, [filters, selected, scope, exact, loaded])

  const toggle = (key: string, v: string) =>
    setSelected((s) => {
      const cur = s[key] ?? []
      return { ...s, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }
    })
  const clear = (key: string) => setSelected((s) => ({ ...s, [key]: [] }))
  const reset = () => {
    setSelected(empty())
    setScope({})
    setExact({})
  }

  const active = filters.some((f) => selected[f.key]?.length)

  const matches = useMemo(() => {
    const live = filters.filter((f) => selected[f.key]?.length)
    return (facets: Facets) =>
      live.every((f) => {
        const picks = selected[f.key]
        const v = facets[f.key]
        if (!f.kit) return picks.includes(typeof v === 'string' ? v : '')
        const list = Array.isArray(v) ? v : v ? [v] : []
        const merge = !!f.exactOptions && !exact[f.key]
        return picks.every((p) => kitHas(list, p, scope[f.key] ?? '', merge))
      })
  }, [filters, selected, scope, exact])

  const scopeLabel = (f: FacetFilter) => f.scopes?.find((o) => o.value === scope[f.key])?.label

  const groups: FilterGroup[] = filters.map((f) => {
    const opts = exact[f.key] && f.exactOptions ? f.exactOptions : f.options
    const chips = opts.map((v) => {
      const on = !!selected[f.key]?.includes(v)
      if (!f.kit && renderChip) return <span key={v}>{renderChip(f, v, on, () => toggle(f.key, v))}</span>
      return (
        <button key={v} type="button" className={`${chipClass}${on ? ' is-on' : ''}`} onClick={() => toggle(f.key, v)}>
          {icons[v] && <img src={icons[v]} alt="" />}
          {v}
        </button>
      )
    })
    const head = f.kit && (f.note || f.scopes || f.exactOptions) && (
      <div className="qkf-head">
        {f.note && <p className="qkf-note">{f.note}</p>}
        <div className="qkf-switches">
          {f.scopes && (
            <div className="qkf-seg" role="radiogroup" aria-label="Target">
              <span className="qkf-seg-label">Target</span>
              {[{ value: '', label: 'Any' }, ...f.scopes].map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={(scope[f.key] ?? '') === o.value}
                  className={`qkf-seg-btn${(scope[f.key] ?? '') === o.value ? ' is-on' : ''}`}
                  onClick={() => setScope((s) => ({ ...s, [f.key]: o.value }))}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
          {f.exactOptions && (
            <label className="qkf-exact">
              <input
                type="checkbox"
                checked={!!exact[f.key]}
                onChange={(e) => {
                  setExact((s) => ({ ...s, [f.key]: e.target.checked }))
                  clear(f.key)
                }}
              />
              Exact rank (I / II)
            </label>
          )}
        </div>
      </div>
    )
    return {
      id: f.key,
      label: f.label,
      count: selected[f.key]?.length ?? 0,
      onClear: () => {
        clear(f.key)
        setScope((s) => ({ ...s, [f.key]: '' }))
      },
      content: head ? (
        <>
          {head}
          {chips}
        </>
      ) : (
        chips
      ),
    }
  })

  const pills: FilterPill[] = filters.flatMap((f) => {
    const on = scopeLabel(f)
    return (selected[f.key] ?? []).map((v) => ({
      key: `${f.key}:${v}`,
      label: f.kit && on ? `${v} (${on})` : v,
      icon: icons[v],
      onRemove: () => toggle(f.key, v),
    }))
  })

  /** Plain-text names of the active picks, e.g. for an export subtitle. */
  const activeLabels = pills.map((p) => p.label)

  return { groups, pills, matches, active, reset, activeLabels }
}
