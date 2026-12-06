'use client'

// The legacy tier list's pop-up: every piece's full details (Gear Effects per star, skills,
// in-game recommendations, History) without a page per piece. LegacyPieceBox tiles inside
// the provider open it instead of following their link, and ?piece=<id> opens it on load,
// which is where the old /games/dc-dark-legion/legacy/<shared piece> URLs redirect.

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { LegacyDetailView, type LegacyDetails } from './LegacyDetail'
import EntityHistory from '../history/EntityHistory'
import type { HistoryEntry } from '../../lib/history-db'
import type { Legacy } from '../../lib/data'
import { LEGACY_ANCHOR } from '../../lib/legacy-links'
import './legacy-detail.css'

export type PopupChampion = { id: string; name: string; image: string | null }
export type PopupPiece = Legacy & { owner: PopupChampion | null; champions: PopupChampion[] }

type Ctx = { open: (id: string) => void }
const PopupContext = createContext<Ctx | null>(null)

/** Present inside the legacy tier list only; elsewhere tiles are plain links. */
export const useLegacyPopup = () => useContext(PopupContext)

const PLACEHOLDER = '/dcdl/heros/headshot_images/_placeholder.webp'
const noop = () => () => {}

function readParam(): string | null {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get('piece')
}

function writeParam(id: string | null) {
  const url = new URL(window.location.href)
  if (id) url.searchParams.set('piece', id)
  else url.searchParams.delete('piece')
  window.history.replaceState(window.history.state, '', url)
}

export function LegacyPopupProvider({
  pieces, details, history, children,
}: {
  pieces: PopupPiece[]
  details: Record<string, LegacyDetails>
  history: Record<string, HistoryEntry[]>
  children: React.ReactNode
}) {
  // ?piece=<id> on first render after hydration; then local state
  const fromUrl = useSyncExternalStore(noop, readParam, () => null)
  const [chosen, setChosen] = useState<string | null | undefined>(undefined)
  const current = chosen === undefined ? fromUrl : chosen
  const piece = current ? pieces.find((p) => p.id === current) ?? null : null

  const open = useCallback((id: string) => { setChosen(id); writeParam(id) }, [])
  const close = useCallback(() => { setChosen(null); writeParam(null) }, [])

  return (
    <PopupContext.Provider value={{ open }}>
      {children}
      {piece && (
        <LegacyModal piece={piece} details={details[piece.id] ?? null} history={history[piece.id] ?? []} onClose={close} />
      )}
    </PopupContext.Provider>
  )
}

function LegacyModal({ piece, details, history, onClose }: { piece: PopupPiece; details: LegacyDetails | null; history: HistoryEntry[]; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      prev?.focus?.()
    }
  }, [onClose])

  const others = piece.champions.filter((c) => c.id !== piece.owner?.id)

  return (
    <div className="ld-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={panel} className="ld-panel ld-panel--modal" role="dialog" aria-modal="true" aria-labelledby="ld-modal-title" tabIndex={-1}>
        <button type="button" className="ld-close" onClick={onClose} aria-label="Close">×</button>
        <LegacyDetailView piece={piece} data={details} level={2} titleId="ld-modal-title" />

        {piece.owner && (
          <p className="ld-owner">
            Signature piece of{' '}
            <Link prefetch={false} href={`/games/dc-dark-legion/heros/${piece.owner.id}#${LEGACY_ANCHOR}`}>{piece.owner.name}</Link>.
            Their page covers it alongside their kit and History.
          </p>
        )}

        {others.length > 0 && (
          <section className="ld-section">
            <h3 className="ld-h">{piece.owner ? 'Also recommended for' : 'Recommended for'}</h3>
            <div className="sig-legacy__champs">
              {others.map((c) => (
                <Link prefetch={false} key={c.id} href={`/games/dc-dark-legion/heros/${c.id}`} className="sig-legacy__champ">
                  <img src={c.image ?? PLACEHOLDER} alt="" loading="lazy" />
                  <span>{c.name}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <EntityHistory name={piece.name} entries={history} headingId="ld-modal-history" level={3} plain />

        <footer className="ld-foot">
          <Link prefetch={false} href={`/games/dc-dark-legion/legacy/community-tier#${piece.id}`}>Community tier votes →</Link>
          <button type="button" className="ld-link" onClick={onClose}>Back to the tier list</button>
        </footer>
      </div>
    </div>
  )
}
