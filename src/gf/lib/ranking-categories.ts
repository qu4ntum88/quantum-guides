// Quantum's Godforge rankings: one tier list per use (isomorphic, safe for client components).
// The overall list is the original `gf_hero` list; every other category is its own board in
// `official_tiers` (entity_type `gf_hero_<id>`, allowed by the official_tiers_entity_type_check
// pattern added 2026-12-04). Each board shows on the public site only once Quantum saves it
// (src/gf/lib/rankings.ts); until then the admin board opens on the draft in
// src/gf/data/rankings-draft.json (scripts/seed-gf-rankings.mjs).

export type GfRankGroup = 'General' | 'Ascension Dungeons' | 'Equipment Dungeons' | 'Gold Dungeons' | 'Bosses'

export interface GfRankCategory {
  id: string
  label: string
  group: GfRankGroup
  /** official_tiers entity_type. */
  type: string
  /** The dungeon's boss, shown as a subtitle. */
  boss?: string
  /** Dungeon page slug (src/gf/data/dungeons.json). */
  dungeon?: string
  /** Not ranked yet (no kit data); listed as "coming soon" once public. */
  soon?: boolean
  /** Kept off the public "coming soon" list until Quantum saves the board. */
  quiet?: boolean
  blurb: string
}

const dungeon = (
  id: string,
  label: string,
  group: GfRankGroup,
  boss: string,
  blurb: string,
  extra: Partial<GfRankCategory> = {},
): GfRankCategory => ({ id, label, group, boss, dungeon: id, type: `gf_hero_${id}`, blurb, ...extra })

export const GF_RANK_CATEGORIES: GfRankCategory[] = [
  {
    id: 'overall',
    label: 'Overall',
    group: 'General',
    type: 'gf_hero',
    blurb: 'General campaign value: how useful a hero is across the whole game, weighed from every list below.',
  },
  {
    id: 'pvp',
    label: 'PvP',
    group: 'General',
    type: 'gf_hero_pvp',
    blurb: 'Against another player’s team of five: turn meter control, speed, disables, AoE damage and debuffs.',
  },
  {
    id: 'campaign',
    label: 'Campaign',
    group: 'General',
    type: 'gf_hero_campaign',
    blurb: 'Clearing story stages: AoE damage, turn meter, disables and staying alive through several waves.',
  },
  dungeon('shrine-of-hercules', 'Shrine of Hercules', 'Ascension Dungeons', 'The Dark Tempest',
    'AoE hits with ACC Down and turn meter cuts, a boss immune to disables that cleanses and heals itself.'),
  dungeon('guan-yins-lotus-temple', 'Guan Yin’s Lotus Temple', 'Ascension Dungeons', 'The Plague of Luxor',
    'Vulnerable and damage-over-time on your team, and a boss that grows stronger from every debuff it places.'),
  dungeon('forest-glade-of-kitsune', 'Forest Glade of Kitsune', 'Ascension Dungeons', 'The Winged Reaper',
    'AoE ATK Down and DEF Down, Divinity drain, and less damage taken from Basic and Core skills than from Ultimates.'),
  dungeon('annwn', 'Annwn', 'Ascension Dungeons', 'The Desecrated Daimyo',
    'FTH Down and SPD Down on your team, and a boss that shields, cleanses and counterattacks while buffed.'),
  dungeon('gardens-of-tamoanchan', 'Gardens of Tamoanchan', 'Ascension Dungeons', 'The Ravenous Hunger',
    'Drain that destroys Max HP and steals Divinity, a boss immune to disables, and an Ultimate that devours a hero.'),
  dungeon('hags-hollow', 'Hag’s Hollow', 'Equipment Dungeons', 'Gwrach Y Rhibyn',
    'Cursed Totems cut her damage taken by 90% and come back each turn; disables bounce to the totems.'),
  dungeon('fafnirs-lair', 'Fafnir’s Lair', 'Equipment Dungeons', 'Fafnir',
    'Stacking Blaze, damage that grows with it, and debuffs that spread in the second phase.'),
  dungeon('svarogs-hoard', 'Svarog’s Hoard', 'Equipment Dungeons', 'Zmey',
    'Steals your buffs and grows from them, destroys Max HP, and is held back by FTH Down.'),
  dungeon('workshop-of-ptah', 'Workshop of Ptah', 'Equipment Dungeons', 'High Priest of Ptah',
    'Acid and Aetherburn on shielded heroes, an execute in Isfet form, and Divinity fed by turn meter cuts.'),
  dungeon('forge-of-brokkr', 'Forge of Brokkr', 'Equipment Dungeons', 'Colossus of Asgard',
    'DEF Down, SPD Down and Aetherburn on your team, bellows that buff the boss, and healing from debuff and Max HP damage.'),
  dungeon('treasury-of-midas', 'Treasury of Midas', 'Gold Dungeons', 'Golden Guardian',
    'A 50-turn score attack: Crushing Hits, many hits and cleansing matter more than staying power.'),
  {
    id: 'chronos',
    label: 'Chronos',
    group: 'Bosses',
    type: 'gf_hero_chronos',
    soon: true,
    quiet: true,
    blurb: 'A boss whose kit changes every day.',
  },
]

export const GF_RANK_BY_ID = new Map(GF_RANK_CATEGORIES.map((c) => [c.id, c]))
export const GF_RANK_TYPES = GF_RANK_CATEGORIES.map((c) => c.type)
export const isGfRankType = (t: string) => GF_RANK_TYPES.includes(t)
export const gfRankByType = (t: string) => GF_RANK_CATEGORIES.find((c) => c.type === t)

/** Tier-list URL for one category (the overall list is the bare page). */
export const gfRankPath = (id: string) => `/games/godforge/hero-tier-list${id === 'overall' ? '' : `?list=${id}`}`

// ── The overall list as the average of the others ────────────────────────────

/** Tier points for averaging: S 6, A+ 5, A 4, B 3, C 2, D 1, F 0. */
export const GF_TIER_POINTS: Record<string, number> = { S: 6, 'A+': 5, A: 4, B: 3, C: 2, D: 1, F: 0 }
const BY_POINTS = Object.entries(GF_TIER_POINTS).sort((a, b) => b[1] - a[1]).map(([t]) => t)

/**
 * Each hero's average tier across the given boards (a hero a board leaves unranked doesn't
 * count against them there), rounded to the nearest tier: mostly A with a B, a few A+ and an
 * S averages to A. Highest average first; heroes on no board come last, unranked.
 */
export function averageBoards(boards: { id: string; tier: string }[][], ids: string[]): { id: string; tier: string; avg: number | null }[] {
  const sums = new Map<string, { n: number; total: number }>()
  for (const board of boards) {
    for (const e of board) {
      const p = GF_TIER_POINTS[e.tier]
      if (p === undefined) continue
      const s = sums.get(e.id) ?? { n: 0, total: 0 }
      s.n++
      s.total += p
      sums.set(e.id, s)
    }
  }
  return ids
    .map((id) => {
      const s = sums.get(id)
      const avg = s ? s.total / s.n : null
      // Round half up so 4.5 (between A and A+) counts as A+.
      return { id, avg, tier: avg === null ? '' : BY_POINTS[6 - Math.floor(avg + 0.5)] }
    })
    .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1))
}
