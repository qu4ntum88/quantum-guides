'use client'

import { useState } from 'react'

const TIER_RANK: Record<string, number> = { 'S+': 0, S: 1, 'A+': 2, A: 3, B: 4, C: 5, D: 6 }

type Size = 'sm' | 'md' | 'lg'

// Rule: no badge on a portrait (NEW, $, the eye, the ▲/▼ arrow) looks bigger
// than the champion class icon in the top-left corner. HeroBox gives that icon a
// w-5 (1.25rem) box on compact Tier List tiles and w-8 (2rem) in the Grid, but
// the art only fills ~75-85% of its box, and our badges are solid shapes that
// read heavier than a line icon — so they're sized to ~70% of the box (circles),
// NEW about as wide as the icon, and the arrow glyph about as tall as a circle.
// Change CLASS_ICON with HeroBox. 'lg' is the champion page header, not a portrait.
const CLASS_ICON = { sm: '1.25rem', md: '2rem' }

const SZ = {
  sm:  { newFont: '0.75rem', circleSize: '0.875rem', circleFont: '0.6rem', border: '1px',   arrowFont: '1.1rem', arrowEdge: '1.5px' },
  md:  { newFont: '1.2rem',  circleSize: '1.375rem', circleFont: '0.9rem', border: '1.5px', arrowFont: '1.8rem', arrowEdge: '2px'   },
  lg:  { newFont: '1.75rem', circleSize: '2rem',     circleFont: '1.25rem', border: '1.5px', arrowFont: '1.4rem', arrowEdge: '2px'  },
}

const WATCH_TITLE = "Watching: this ranking may move with game updates"

function NewBadge({ size = 'md' }: { size?: Size }) {
  const s = SZ[size]
  return (
    <span style={{
      fontFamily: "'Bangers', cursive",
      fontSize: s.newFont,
      color: '#ef4444',
      textShadow: '-1px -1px 0 white, 1px -1px 0 white, -1px 1px 0 white, 1px 1px 0 white',
      letterSpacing: '0.06em',
      lineHeight: 1,
      userSelect: 'none',
      display: 'block',
    }}>
      NEW
    </span>
  )
}

function P2WBadge({ size = 'md' }: { size?: Size }) {
  const s = SZ[size]
  return (
    <div style={{
      width: s.circleSize,
      height: s.circleSize,
      borderRadius: '50%',
      background: '#16a34a',
      border: `${s.border} solid white`,
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontWeight: 900,
      fontSize: s.circleFont,
      lineHeight: 1,
      userSelect: 'none' as const,
      flexShrink: 0,
      boxShadow: '0 1px 4px rgba(0,0,0,0.5)',
    }}>
      $
    </div>
  )
}

/** White eye on a black disc: Quantum is watching this ranking as the game updates. */
function WatchBadge({ size = 'md' }: { size?: Size }) {
  const s = SZ[size]
  return (
    <div
      title={WATCH_TITLE}
      aria-label={WATCH_TITLE}
      role="img"
      style={{
        width: s.circleSize,
        height: s.circleSize,
        borderRadius: '50%',
        background: '#000',
        border: `${s.border} solid white`,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 1px 4px rgba(0,0,0,0.5)',
        userSelect: 'none' as const,
      }}
    >
      <svg viewBox="0 0 24 24" width="68%" height="68%" aria-hidden="true">
        <path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12Z" fill="#fff" />
        <circle cx="12" cy="12" r="4.4" fill="#000" />
        <circle cx="12" cy="12" r="2" fill="#fff" />
      </svg>
    </div>
  )
}

function TierChangeBadge({
  previousTier,
  currentTier,
  size = 'md',
}: {
  previousTier: string
  currentTier: string
  size?: Size
}) {
  const [hovered, setHovered] = useState(false)
  const s = SZ[size]
  const prevRank = TIER_RANK[previousTier] ?? 99
  const currRank = TIER_RANK[currentTier] ?? 99
  const isUp = prevRank > currRank
  const arrow = isUp ? '▲' : '▼'

  return (
    <div
      style={{ position: 'relative', display: 'inline-flex' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span style={{
        fontSize: s.arrowFont,
        color: '#ffffff',
        textShadow: `0 0 6px rgba(255,255,255,0.8), -${s.arrowEdge} -${s.arrowEdge} 0 #000, ${s.arrowEdge} -${s.arrowEdge} 0 #000, -${s.arrowEdge} ${s.arrowEdge} 0 #000, ${s.arrowEdge} ${s.arrowEdge} 0 #000`,
        lineHeight: 1,
        userSelect: 'none' as const,
        cursor: 'default',
        display: 'block',
      }}>
        {arrow}
      </span>
      {hovered && (
        <div style={{
          position: 'absolute',
          bottom: 'calc(100% + 4px)',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#1a1a2e',
          border: '1px solid rgba(251,191,36,0.5)',
          borderRadius: '0.375rem',
          padding: '0.6rem 1rem',
          fontSize: '1.4rem',
          color: '#fbbf24',
          whiteSpace: 'nowrap',
          zIndex: 9999,
          pointerEvents: 'none',
          boxShadow: '0 4px 12px rgba(0,0,0,0.8)',
        }}>
          {previousTier} → {currentTier}
        </div>
      )}
    </div>
  )
}

export function EntryBadgeGroup({
  isNew,
  isP2W,
  isWatching,
  previousTier,
  currentTier,
  size = 'md',
  tierBottom = '2.5rem',
  belowClassIcon = false,
}: {
  isNew?: boolean
  isP2W?: boolean
  isWatching?: boolean
  previousTier?: string
  currentTier?: string
  size?: Size
  tierBottom?: string
  /** The tile has a class icon in the top-left, so the eye sits under it. */
  belowClassIcon?: boolean
}) {
  const showTierChange =
    !!previousTier &&
    !!currentTier &&
    previousTier !== currentTier &&
    TIER_RANK[previousTier] !== undefined &&
    TIER_RANK[currentTier] !== undefined

  if (!isNew && !isP2W && !isWatching && !showTierChange) return null

  return (
    <>
      {isWatching && (
        <div style={{
          position: 'absolute',
          // Centred under the class icon when there is one.
          top: belowClassIcon ? `calc(${CLASS_ICON[size === 'md' ? 'md' : 'sm']} + 0.1rem)` : '0.15rem',
          left: belowClassIcon ? `calc((${CLASS_ICON[size === 'md' ? 'md' : 'sm']} - ${SZ[size].circleSize}) / 2)` : '0.15rem',
          zIndex: 10,
        }}>
          <WatchBadge size={size} />
        </div>
      )}
      {(isNew || isP2W) && (
        <div style={{
          position: 'absolute',
          top: '0.25rem',
          right: '0.25rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '0.15rem',
          zIndex: 10,
        }}>
          {isNew && <NewBadge size={size} />}
          {isP2W && <P2WBadge size={size} />}
        </div>
      )}
      {showTierChange && (
        <div style={{
          position: 'absolute',
          bottom: tierBottom,
          right: 0,
          zIndex: 10,
        }}>
          <TierChangeBadge previousTier={previousTier!} currentTier={currentTier!} size={size} />
        </div>
      )}
    </>
  )
}

export function PageEntryBadges({
  isNew,
  isP2W,
  isWatching,
  previousTier,
  currentTier,
}: {
  isNew?: boolean
  isP2W?: boolean
  isWatching?: boolean
  previousTier?: string
  currentTier?: string
}) {
  const showTierChange =
    !!previousTier &&
    !!currentTier &&
    previousTier !== currentTier &&
    TIER_RANK[previousTier] !== undefined &&
    TIER_RANK[currentTier] !== undefined

  if (!isNew && !isP2W && !isWatching && !showTierChange) return null

  return (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginTop: '0.25rem' }}>
      {isNew && <NewBadge size="lg" />}
      {isP2W && <P2WBadge size="lg" />}
      {isWatching && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <WatchBadge size="lg" />
          <span style={{ color: '#e5e7eb', fontSize: '0.9rem' }}>Watching this ranking</span>
        </div>
      )}
      {showTierChange && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <TierChangeBadge previousTier={previousTier!} currentTier={currentTier!} size="lg" />
          <span style={{ color: '#fbbf24', fontSize: '0.9rem' }}>Tier moved from {previousTier}</span>
        </div>
      )}
    </div>
  )
}
