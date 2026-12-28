// Where a legacy piece lives on the site (isomorphic, safe in client components).
//
// There are no per-piece pages any more (folded in 2026-12-05 after the AdSense review:
// 71 templated pages were a low-value-content signal). A unique piece is shown in full on
// its owner's champion page, in the Signature Legacy Piece section (#legacy); every piece,
// unique or shared, opens in the pop-up on the legacy tier list (?piece=<id>). The old
// /games/dc-dark-legion/legacy/<id> URLs redirect to legacyHref() (next.config.js).
import owners from '../data/legacy-owners.json'

const OWNERS = owners as Record<string, string>

export const LEGACY_LIST = '/games/dc-dark-legion/legacy-tier-list'
export const LEGACY_ANCHOR = 'legacy'

/** Site champion id that owns this unique piece, or null for a shared piece. */
export function legacyOwner(id: string): string | null {
  return id !== '_about' && OWNERS[id] ? OWNERS[id] : null
}

/** Unique pieces owned by a champion (Superman has two). */
export function uniquePiecesOf(championId: string): string[] {
  return Object.entries(OWNERS).filter(([k, v]) => k !== '_about' && v === championId).map(([k]) => k)
}

/** The legacy tier list with this piece's pop-up open. */
export const legacyPopupHref = (id: string) => `${LEGACY_LIST}?piece=${encodeURIComponent(id)}`

/** Best place to send a link to a piece: its owner's page for a unique piece, else the pop-up. */
export function legacyHref(id: string): string {
  const owner = legacyOwner(id)
  return owner ? `/games/dc-dark-legion/heros/${owner}#${LEGACY_ANCHOR}` : legacyPopupHref(id)
}

/** Footnote that goes with every legacy take (the takes end in its asterisk). */
export const LEGACY_TAKE_NOTE = 'All legacy piece opinions were formed in collaboration with Tyvokka.'
