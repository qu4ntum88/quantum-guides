'use client'

import { useState } from 'react'
import { newBadgeText, type NewInBeta2 } from './DungeonChanges'

// The in-game Dungeons screen on the site: the same tabs and a boss card per dungeon
// (category label, boss art, headline rewards, name plate).

export type DungeonCard = {
  slug: string
  name: string
  bossName: string
  category: 'Ascension' | 'Weapons' | 'Armor' | 'Gold'
  affinity: string | null
  stageCount: number
  imageUrl: string | null
  newInBeta2: NewInBeta2 | null
  rewards: { name: string; icon_url: string }[]
}

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'Weapons', label: 'Weapons' },
  { id: 'Armor', label: 'Armor' },
  { id: 'Gold', label: 'Gold' },
  { id: 'Ascension', label: 'Ascension' },
] as const

const CARD_LABEL: Record<DungeonCard['category'], string> = { Ascension: 'Ascension', Weapons: 'Weapon', Armor: 'Armor', Gold: 'Gold' }

export default function DungeonBrowser({ dungeons }: { dungeons: DungeonCard[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all')
  const shown = tab === 'all' ? dungeons : dungeons.filter((d) => d.category === tab)

  return (
    <>
      <div className="gfd-tabs" role="toolbar" aria-label="Dungeon type">
        {TABS.map((t) => {
          const n = t.id === 'all' ? dungeons.length : dungeons.filter((d) => d.category === t.id).length
          return (
            <button key={t.id} type="button" className="gfd-tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
              {t.label}<span>{n}</span>
            </button>
          )
        })}
      </div>
      <div className="gfd-grid">
        {shown.map((d) => (
          <a key={d.slug} href={`/games/godforge/dungeons/${d.slug}`} className="gfd-card">
            {d.imageUrl && <img className="gfd-card-art" src={d.imageUrl} alt="" loading="lazy" />}
            <span className="gfd-card-cat">{CARD_LABEL[d.category]}</span>
            {d.newInBeta2 && <span className="gfd-new">{newBadgeText(d.newInBeta2)}</span>}
            {d.affinity && (
              <img
                className="gfd-card-aff"
                src={`/godforge/gf_heroes/affinity/${d.affinity.charAt(0).toUpperCase() + d.affinity.slice(1)}.png`}
                alt={d.affinity}
                title={`${d.affinity.charAt(0).toUpperCase() + d.affinity.slice(1)} Alchemy Stones`}
              />
            )}
            <div className="gfd-card-foot">
              {d.rewards.length > 0 && (
                <div className="gfd-card-rewards">
                  {d.rewards.map((r) => <img key={r.name} src={r.icon_url} alt={r.name} title={r.name} loading="lazy" />)}
                </div>
              )}
              <div className="gfd-card-stage">{d.stageCount} stages</div>
              <div className="gfd-card-plate">
                <strong>{d.name}</strong>
                <small>{d.bossName}</small>
              </div>
            </div>
          </a>
        ))}
      </div>
    </>
  )
}
