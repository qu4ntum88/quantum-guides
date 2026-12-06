import Link from 'next/link'
import { LegacyDetailView, type LegacyDetails } from '@/src/dcdl/components/legacy/LegacyDetail'
import EntityHistory from '@/src/dcdl/components/history/EntityHistory'
import type { HistoryEntry } from '@/src/dcdl/lib/history-db'
import type { HeroResolved, LegacyResolved } from '@/src/dcdl/lib/data'
import { LEGACY_ANCHOR, legacyPopupHref } from '@/src/dcdl/lib/legacy-links'

const PLACEHOLDER = '/dcdl/heros/headshot_images/_placeholder.webp'

export type SignaturePiece = {
  piece: LegacyResolved
  details: LegacyDetails | null
  history: HistoryEntry[]
  /** Other site champions the piece is recommended for (owner excluded). */
  alsoUsedBy: HeroResolved[]
}

/**
 * A champion's unique legacy piece(s), in full, on the champion page (#legacy). This
 * replaced the separate /games/dc-dark-legion/legacy/<id> pages on 2026-12-05; those
 * URLs redirect here. Everything is server-rendered, so the stat tables are in the HTML.
 */
export default function SignatureLegacy({ firstName, pieces }: { firstName: string; pieces: SignaturePiece[] }) {
  if (pieces.length === 0) return null
  const plural = pieces.length > 1
  return (
    <section id={LEGACY_ANCHOR} className="card sig-legacy" aria-labelledby="sig-legacy-heading">
      <h2 id="sig-legacy-heading">Signature Legacy Piece{plural ? 's' : ''}</h2>
      <p className="sig-legacy__intro">
        {plural
          ? `${firstName} has ${pieces.length} unique legacy pieces. Skills marked Exclusive only work when ${firstName} wears the piece.`
          : `${pieces[0].piece.name} is unique to ${firstName}. Skills marked Exclusive only work when ${firstName} wears it.`}{' '}
        Drag the star slider to see the Gear Effects at each star.
      </p>
      {pieces.map(({ piece, details, history, alsoUsedBy }) => (
        <div key={piece.id} className="sig-legacy__piece" id={`${LEGACY_ANCHOR}-${piece.id}`}>
          <div className="ld-panel">
            <LegacyDetailView piece={piece} data={details} level={3} />
          </div>
          {alsoUsedBy.length > 0 && (
            <div className="sig-legacy__also">
              <h4>Also recommended for</h4>
              <div className="sig-legacy__champs">
                {alsoUsedBy.map((h) => (
                  <Link prefetch={false} key={h.id} href={`/games/dc-dark-legion/heros/${h.id}`} className="sig-legacy__champ">
                    <img src={h.imageHeadshot ?? PLACEHOLDER} alt="" loading="lazy" />
                    <span>{h.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          <EntityHistory name={piece.name} entries={history} headingId={`history-${piece.id}`} level={3} plain />
          <p className="sig-legacy__more">
            <Link prefetch={false} href={legacyPopupHref(piece.id)}>Compare it with every legacy piece on the legacy tier list →</Link>
          </p>
        </div>
      ))}
    </section>
  )
}
