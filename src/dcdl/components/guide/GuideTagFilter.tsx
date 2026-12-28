'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

/**
 * A guide hub's `?tag=` filter, run in the browser so the hub stays a static page (no per-request
 * rendering on Vercel). Hides every `[data-guide-tags]` card whose tags don't include the one in the
 * URL and shows a bar saying what's filtered. Tag chips on guide pages link here.
 */
const noop = () => () => {}
const readTag = () => new URLSearchParams(window.location.search).get('tag')?.toLowerCase().trim() || null
const readPath = () => window.location.pathname

export default function GuideTagFilter() {
  const tag = useSyncExternalStore(noop, readTag, () => null)
  const path = useSyncExternalStore(noop, readPath, () => '')
  const countRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!tag) return
    let shown = 0
    document.querySelectorAll<HTMLElement>('[data-guide-tags]').forEach((el) => {
      const hit = (el.dataset.guideTags ?? '').split('|').includes(tag)
      el.hidden = !hit
      if (hit) shown++
    })
    if (countRef.current) countRef.current.textContent = `${shown} ${shown === 1 ? 'guide' : 'guides'}`
  }, [tag])

  if (!tag) return null
  return (
    <div
      role="status"
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
        padding: '0.7rem 1rem', marginBottom: '1.5rem', borderRadius: '8px',
        border: '1px solid rgba(204,164,83,0.35)', background: 'rgba(204,164,83,0.07)', fontSize: '0.88rem',
      }}
    >
      <span>
        <span ref={countRef}>Guides</span> tagged <strong>{tag}</strong>
      </span>
      <a href={path} className="btn">Show all guides</a>
    </div>
  )
}
