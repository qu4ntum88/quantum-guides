'use client'

import { useEffect } from 'react'
import { TIER_COLORS } from '../tiers'
import type { TileEntity } from './QTile'

export interface UnitPreviewSkill {
  name: string
  type?: string | null
  icon?: string | null
  text: string
}

export interface UnitPreview {
  subtitle?: string | null
  stats?: { label: string; value: string }[]
  skills?: UnitPreviewSkill[]
}

/**
 * Lightweight stats/skills preview modal for units without a written guide yet.
 * Keeps tier lists and grids 100% usable without exposing thin standalone unit pages.
 */
export default function UnitPreviewModal({
  entity,
  tier,
  onClose,
}: {
  entity: TileEntity | null
  tier?: string | null
  onClose: () => void
}) {
  useEffect(() => {
    if (!entity) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [entity, onClose])

  if (!entity || !entity.preview) return null
  const { subtitle, stats = [], skills = [] } = entity.preview

  return (
    <div
      className="qpm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpm-title"
      onClick={onClose}
    >
      <div className="qpm-card" style={{ '--rarity': entity.rarityColor } as React.CSSProperties} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="qpm-close" onClick={onClose} aria-label="Close preview">
          ×
        </button>

        <div className="qpm-head">
          <div className="qpm-portrait">
            <img
              src={entity.img}
              alt={entity.name}
              style={entity.fit === 'contain' ? { objectFit: 'contain', objectPosition: 'bottom' } : undefined}
            />
          </div>
          <div className="qpm-meta">
            <div className="qpm-badges">
              {entity.rarity && (
                <span className="qpm-rarity" style={{ color: entity.rarityColor }}>
                  {entity.rarity}
                </span>
              )}
              {tier && (
                <span className="qpm-tier" style={{ background: TIER_COLORS[tier] ?? '#666' }}>
                  {tier}
                </span>
              )}
            </div>
            <h3 id="qpm-title" className="qpm-title">{entity.name}</h3>
            {subtitle && <p className="qpm-sub">{subtitle}</p>}
          </div>
        </div>

        <div className="qpm-body">
          {stats.length > 0 && (
            <div className="qpm-stats">
              {stats.map((s) => (
                <div key={s.label} className="qpm-stat">
                  <span>{s.label}</span>
                  <strong>{s.value}</strong>
                </div>
              ))}
            </div>
          )}

          {skills.length > 0 && (
            <div className="qpm-skills">
              <p className="qpm-label">Kit preview</p>
              {skills.map((sk, i) => (
                <div key={`${sk.name}-${i}`} className="qpm-skill">
                  {sk.icon && <img src={sk.icon} alt="" className="qpm-skill-ico" />}
                  <div className="qpm-skill-text">
                    <div className="qpm-skill-head">
                      <strong>{sk.name}</strong>
                      {sk.type && <span className="qpm-skill-type">{sk.type}</span>}
                    </div>
                    {sk.text && <p>{sk.text}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
