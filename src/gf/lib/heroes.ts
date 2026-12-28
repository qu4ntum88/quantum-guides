import fs from 'fs'
import path from 'path'
import type { GfHero } from '../components/GfHeroBox'
import { resolveGameTiers } from '@/src/qgg/game-tiers'
import { RARITY_COLORS, RARITY_ORDER } from '@/src/qgg/tiers'
import { isUnitIndexable, noteFlags } from '@/src/qgg/notes'
import type { BrowserEntity, BrowserFilter } from '@/src/qgg/components/TierBrowser'
import type { UnitPreview } from '@/src/qgg/components/UnitPreviewModal'
import { kitFilterDefs } from '@/src/qgg/kit-filters'
import { getGfKitTags, gfEffectIcons } from './kit-tags'

// Godforge read layer. heroes.json is the roster (slug ids, local art, rarity, realm, Quantum's
// tier); src/gf/data/game/heroes/<slug>.json is each hero's page data, built from the game
// export by scripts/sync-godforge.mjs.

export interface GfRosterHero {
  id: string
  name: string
  fullArt: string
  portrait: string | null
  /** Painted portrait card from the content creator drive (scripts/import-gf-art.mjs). */
  card?: string | null
  rarity: string | null
  affinity: string | null
  allegiance: string | null
  archetype: string | null
  faction: string | null
  tier?: string | null
}

export type GfHeroPage = GfHero & { slug: string; summary: string | null; lore: string | null }

export const ARCHETYPES = ['Brawler', 'Defender', 'Disruptor', 'Invoker', 'Slayer'] as const

const DATA = path.join(process.cwd(), 'src/gf/data')
const read = <T,>(rel: string): T => JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8'))

/** Playable heroes only (the dungeon bosses in heroes.json have no rarity). */
export const getGfRoster = (): GfRosterHero[] => read<GfRosterHero[]>('heroes.json').filter((h) => h.rarity)

export function getGfHero(slug: string): GfHeroPage | null {
  if (!/^[a-z0-9_-]+$/.test(slug)) return null
  try {
    return read<GfHeroPage>(`game/heroes/${slug}.json`)
  } catch {
    return null
  }
}

/** Every page-ready hero slug (roster heroes the export covers). */
export function getGfHeroSlugs(): string[] {
  try {
    return fs.readdirSync(path.join(DATA, 'game/heroes')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
  } catch {
    return []
  }
}

export const titleCase = (s: string | null | undefined) => (s ? s[0] + s.slice(1).toLowerCase() : s ?? null)

export const gfIcon = {
  faction: (f: string | null) => (f ? `/godforge/gf_heroes/factions/${f.toUpperCase()}.png` : null),
  archetype: (a: string | null) => (a ? `/godforge/gf_heroes/archetypes/Archetype_${a}.png` : null),
  affinity: (a: string | null) => (a ? `/godforge/gf_heroes/affinity/${a}.png` : null),
  allegiance: (a: string | null) => (a ? `/godforge/gf_heroes/allegiances/Allegiance_${a}.png` : null),
}

export const gfHeroPath = (slug: string) => `/games/godforge/heroes/${slug}`

/** The roster with Quantum's tiers applied (Supabase → heroes.json → rarity seed). */
export const getGfTieredRoster = () => resolveGameTiers('gf_hero', getGfRoster())

function gfPreview(h: GfRosterHero): UnitPreview | undefined {
  if (isUnitIndexable('godforge', h.id)) return undefined
  const full = getGfHero(h.id)
  const realm = titleCase(h.faction)
  const statsObj = full?.stats as ({ max?: Record<string, number> } | Record<string, number>) | undefined
  const src = (statsObj && 'max' in statsObj && statsObj.max && typeof statsObj.max === 'object'
    ? statsObj.max
    : statsObj) as Record<string, number> | undefined
  const statPairs: [string, string][] = [
    ['HP', src?.hp != null ? src.hp.toLocaleString() : ''],
    ['ATK', src?.atk != null ? src.atk.toLocaleString() : ''],
    ['DEF', src?.def != null ? src.def.toLocaleString() : ''],
    ['SPD', src?.spd != null ? src.spd.toLocaleString() : ''],
  ]
  return {
    subtitle: [h.rarity, h.affinity, h.archetype, realm].filter(Boolean).join(' · ') || null,
    stats: statPairs.filter(([, v]) => v).map(([label, value]) => ({ label, value })),
    skills: (full?.skills ?? []).slice(0, 4).map((s) => ({
      name: s.name ?? s.type,
      type: s.type,
      icon: s.icon_url ?? null,
      text: (s.description ?? '').trim().slice(0, 260),
    })),
  }
}

export function gfEntities(heroes: GfRosterHero[]): BrowserEntity[] {
  const kits = getGfKitTags()
  return heroes.map((h) => {
    const realm = titleCase(h.faction)
    const preview = gfPreview(h)
    return {
      id: h.id,
      name: h.name,
      href: gfHeroPath(h.id),
      img: h.portrait || h.fullArt,
      fit: h.portrait ? 'contain' : 'cover',
      rarity: h.rarity,
      rarityColor: RARITY_COLORS[h.rarity ?? ''] ?? '#666',
      cornerTL: h.faction ? { icon: gfIcon.faction(h.faction)!, label: realm ?? h.faction } : null,
      cornerTR: h.affinity ? { icon: gfIcon.affinity(h.affinity)!, label: h.affinity } : null,
      caption: `${h.name} · ${[h.rarity, h.affinity, h.archetype, realm].filter(Boolean).join(' · ')}`,
      flags: noteFlags('godforge', h.id),
      group: h.archetype,
      facets: { rarity: h.rarity, affinity: h.affinity, allegiance: h.allegiance, realm, archetype: h.archetype, ...kits.get(h.id) },
      ...(preview ? { preview, previewHref: `/games/godforge/hero-tier-list?preview=${encodeURIComponent(h.id)}` } : {}),
    }
  })
}

export function gfFilters(heroes: GfRosterHero[]): BrowserFilter[] {
  const kits = getGfKitTags()
  const opts = (vals: (string | null)[]) => [...new Set(vals.filter((v): v is string => !!v))].sort()
  return [
    { key: 'rarity', label: 'Rarity', param: 'rarity', options: RARITY_ORDER.filter((r) => heroes.some((h) => h.rarity === r)) },
    { key: 'affinity', label: 'Affinity', param: 'affinity', options: opts(heroes.map((h) => h.affinity)) },
    { key: 'allegiance', label: 'Allegiance', param: 'allegiance', options: opts(heroes.map((h) => h.allegiance)) },
    { key: 'realm', label: 'Realm', param: 'realm', options: opts(heroes.map((h) => titleCase(h.faction))) },
    { key: 'archetype', label: 'Archetype', param: 'archetype', options: [...ARCHETYPES] },
    ...kitFilterDefs(
      heroes.map((h) => kits.get(h.id) ?? {}),
      { mergeRanks: true },
    ).map((d) => ({ ...d, kit: true })),
  ]
}

/** label → icon, for filter chips. */
export function gfIcons(heroes: GfRosterHero[]): Record<string, string> {
  const out: Record<string, string> = gfEffectIcons()
  for (const h of heroes) {
    if (h.affinity) out[h.affinity] = gfIcon.affinity(h.affinity)!
    if (h.allegiance) out[h.allegiance] = gfIcon.allegiance(h.allegiance)!
    if (h.faction) out[titleCase(h.faction)!] = gfIcon.faction(h.faction)!
    if (h.archetype) out[h.archetype] = gfIcon.archetype(h.archetype)!
  }
  return out
}
