'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Client-side `?tag=` filter + keyword search for the guides hub so the hub stays
 * static (no per-request SSR on Vercel). Filters every `[data-guide-tags]` card by
 * tag and/or search query (matching card text and tags).
 */
const noop = () => () => {}
const readTag = () => new URLSearchParams(window.location.search).get('tag')?.toLowerCase().trim() || null
const readPath = () => window.location.pathname

export default function GuideTagFilter() {
  const tag = useSyncExternalStore(noop, readTag, () => null)
  const path = useSyncExternalStore(noop, readPath, () => '')
  const [query, setQuery] = useState('')
  const [shownCount, setShownCount] = useState<number | null>(null)

  useEffect(() => {
    const q = query.trim().toLowerCase()
    const active = Boolean(tag || q)
    let shown = 0
    document.querySelectorAll<HTMLElement>('[data-guide-tags]').forEach((el) => {
      const tags = (el.dataset.guideTags ?? '').split('|').filter(Boolean)
      const tagHit = !tag || tags.includes(tag)
      const textHit = !q || (el.textContent ?? '').toLowerCase().includes(q) || tags.some((t) => t.includes(q))
      const visible = tagHit && textHit
      el.hidden = !visible
      if (visible) shown++
    })
    setShownCount(active ? shown : null)
  }, [tag, query])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guides by title, champion, or topic…"
          aria-label="Search guides"
          style={{
            flex: '1 1 260px',
            maxWidth: '460px',
            padding: '0.6rem 0.9rem',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.16)',
            background: 'rgba(10, 10, 20, 0.85)',
            color: '#fff',
            fontSize: '0.88rem',
            outline: 'none',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            style={{
              padding: '0.55rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'transparent',
              color: '#ccc',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
        {shownCount !== null && (
          <span role="status" style={{ fontSize: '0.82rem', color: '#aaa' }}>
            {shownCount} {shownCount === 1 ? 'guide' : 'guides'} shown
          </span>
        )}
      </div>

      {tag && (
        <div
          role="status"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
            padding: '0.7rem 1rem', borderRadius: '8px',
            border: '1px solid rgba(204,164,83,0.35)', background: 'rgba(204,164,83,0.07)', fontSize: '0.88rem',
          }}
        >
          <span>
            Filtering by tag <strong>{tag}</strong>
          </span>
          <a href={path} className="btn">Show all guides</a>
        </div>
      )}
    </div>
  )
}
