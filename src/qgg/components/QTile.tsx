import Link from 'next/link'
import { TIER_COLORS } from '../tiers'
import type { UnitPreview } from './UnitPreviewModal'

export interface TileEntity {
  id: string
  name: string
  href: string
  img: string
  rarity: string | null
  rarityColor: string
  /** Small icons drawn in the top corners (e.g. element / class). */
  cornerTL?: { icon: string; label: string } | null
  cornerTR?: { icon: string; label: string } | null
  /** One-line hover summary. */
  caption?: string
  /** 'contain' for transparent cut-out portraits, so heads aren't cropped. */
  fit?: 'cover' | 'contain'
  /** 'card': a tall torn-edge card (Void Hunters) instead of the square frame; the rarity shows as a glow. */
  shape?: 'square' | 'card'
  /** Quantum's Pay-to-Win / New / Watching markers (src/qgg/notes.ts). */
  flags?: { p2w: boolean; isNew: boolean; watching?: boolean }
  /** Set when the unit has no written guide yet: opens a preview modal instead of a thin page. */
  preview?: UnitPreview
  /** Fallback link (tier list with ?preview=<id>) used when rendered outside TierBrowser. */
  previewHref?: string
}

/** Portrait tile shared by every game: rarity frame, two corner icons, optional tier tag, name. */
export default function QTile({
  e,
  tier,
  dimmed,
  size = 'md',
  onPreview,
}: {
  e: TileEntity
  tier?: string | null
  dimmed?: boolean
  size?: 'sm' | 'md'
  onPreview?: (e: TileEntity) => void
}) {
  const className = `qt qt--${size}${e.shape === 'card' ? ' qt--card' : ''}${dimmed ? ' is-dim' : ''}`
  const style = { '--rarity': e.rarityColor } as React.CSSProperties
  const title = e.caption ?? e.name
  const inner = (
    <>
      <span className="qt-frame">
        <img
          className="qt-img"
          src={e.img}
          alt={e.name}
          loading="lazy"
          width={128}
          height={e.shape === 'card' ? 168 : 128}
          style={e.fit === 'contain' ? { objectFit: 'contain', objectPosition: 'bottom' } : undefined}
        />
        {e.cornerTL && <img className="qt-ico qt-ico--tl" src={e.cornerTL.icon} alt={e.cornerTL.label} />}
        {e.cornerTR && <img className="qt-ico qt-ico--tr" src={e.cornerTR.icon} alt={e.cornerTR.label} />}
        {/* Same layout as the DCDL tiles: NEW / $ under the top-right icon, the eye
            under the top-left one, every badge the size of a corner icon. */}
        {e.flags && (e.flags.isNew || e.flags.p2w) && (
          <span className="qt-flags">
            {e.flags.isNew && <span className="qt-flag qt-flag--new">NEW</span>}
            {e.flags.p2w && <span className="qt-flag qt-flag--p2w" title="Pay to win">$</span>}
          </span>
        )}
        {e.flags?.watching && (
          <span className="qt-flags qt-flags--left">
            <span className="qt-flag qt-flag--watch" title="Watching: this ranking may move with game updates" aria-label="Watching" role="img">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12Z" fill="#fff" />
                <circle cx="12" cy="12" r="4.4" fill="#000" />
                <circle cx="12" cy="12" r="2" fill="#fff" />
              </svg>
            </span>
          </span>
        )}
        {tier && (
          <span className="qt-tier" style={{ background: TIER_COLORS[tier] ?? '#666' }}>
            {tier}
          </span>
        )}
      </span>
      <span className="qt-name">{e.name}</span>
    </>
  )

  if (e.preview && onPreview) {
    return (
      <button type="button" className={className} style={style} title={title} onClick={() => onPreview(e)}>
        {inner}
      </button>
    )
  }

  return (
    <Link prefetch={false} href={e.preview && e.previewHref ? e.previewHref : e.href} className={className} style={style} title={title}>
      {inner}
    </Link>
  )
}
