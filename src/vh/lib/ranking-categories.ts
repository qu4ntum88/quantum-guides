// Quantum's Void Hunters rankings per use (isomorphic, safe for client components). The overall
// list is the original `vh_hunter` list; every other category is its own board in
// `official_tiers` (entity_type `vh_hunter_<id>`). A board shows on the public site only once it
// is saved (src/vh/lib/rankings.ts).

export interface VhRankCategory {
  id: string
  label: string
  /** official_tiers entity_type. */
  type: `vh_hunter_${string}`
  blurb: string
}

const board = (id: string, label: string, blurb: string): VhRankCategory => ({ id, label, type: `vh_hunter_${id}`, blurb })

export const VH_RANK_CATEGORIES: VhRankCategory[] = [
  board('campaign', 'Campaign', 'Clearing story stages: area damage, control and staying alive from fight to fight.'),
  board('hunting-grounds', 'Hunting Grounds', 'Long runs of back-to-back fights: sustain, scaling and a kit that holds up without a reset.'),
  board('bosses', 'Bosses', 'One large enemy: single-target damage, debuffs that stick to a boss, and keeping the squad alive.'),
  board('pvp', 'PvP', 'Against another player’s squad: speed, control, burst and survival.'),
]

export const vhRankByType = (t: string) => VH_RANK_CATEGORIES.find((c) => c.type === t)
