'use client'

import { useEffect } from 'react'

/**
 * Opens a folded section when the URL's #hash points at it or at something inside it
 * (old /legacy/<id> redirects land on #legacy; the jump bar links to each section), then
 * scrolls it into view. Chrome opens <details> on its own for fragments; this covers the rest.
 */
export default function FoldHashOpener() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (!id) return
      const el = document.getElementById(id)
      if (!el) return
      let d: HTMLElement | null = el.closest('details')
      let opened = false
      while (d) {
        if (d instanceof HTMLDetailsElement && !d.open) { d.open = true; opened = true }
        d = d.parentElement?.closest('details') ?? null
      }
      if (opened) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }))
    }
    open()
    window.addEventListener('hashchange', open)
    // A click on a jump link whose hash is already in the URL fires no hashchange.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]')
      if (a && a.getAttribute('href') === window.location.hash) open()
    }
    document.addEventListener('click', onClick)
    return () => { window.removeEventListener('hashchange', open); document.removeEventListener('click', onClick) }
  }, [])
  return null
}
