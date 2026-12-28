import type { Hunter } from '../components/HunterBox'
import { resolveGameTiers } from '@/src/qgg/game-tiers'
import { RARITY_COLORS, RARITY_ORDER } from '@/src/qgg/tiers'
import { isUnitIndexable, noteFlags } from '@/src/qgg/notes'
import type { BrowserEntity, BrowserFilter } from '@/src/qgg/components/TierBrowser'
import type { UnitPreview } from '@/src/qgg/components/UnitPreviewModal'
import { kitFilterDefs, type KitTags } from '@/src/qgg/kit-filters'
import { buildVhKitTags } from './kit-tags'
import { getStatusEffects } from './status-effects'

// Void Hunters read layer for the tier list. hunters.json is the roster; Quantum's tier
// comes from Supabase, then a `tier` field on the hunter, then the rarity seed.

export const VH_CLASSES = ['Attacker', 'Balanced', 'Support', 'Tank'] as const

type VhHunter = Hunter & { tier?: string | null }

const first = (v: unknown) => (Array.isArray(v) && v.length ? String(v[0]) : null)

export function getVhRoster(): VhHunter[] {
  return (require('@/src/vh/data/hunters.json') as VhHunter[]).filter((h) => h.rarity)
}

export const vhHunterPath = (id: string) => `/games/void-hunters/hunters/${id}`

export const getVhTieredRoster = () => resolveGameTiers('vh_hunter', getVhRoster())

/**
 * Kit tags for the tier list filters, read against the effects the site may show (hidden ones
 * are dropped by getStatusEffects before they get here), plus those effects' icons.
 */
export async function getVhKitTags(hunters: VhHunter[]): Promise<{ kits: Map<string, KitTags>; icons: Record<string, string> }> {
  const effects = await getStatusEffects()
  const kits = buildVhKitTags(hunters as unknown as Parameters<typeof buildVhKitTags>[0], effects)
  return { kits, icons: Object.fromEntries(effects.filter((e) => e.image).map((e) => [e.name, e.image])) }
}

function vhPreview(h: VhHunter): UnitPreview | undefined {
  if (isUnitIndexable('voidhunters', h.id)) return undefined
  const st = h.stats
  const stats = st
    ? [
        ['ATK', st.attack.toLocaleString()],
        ['DEF', st.defense.toLocaleString()],
        ['HP', st.health.toLocaleString()],
        ['SPD', st.speed.toLocaleString()],
      ].map(([label, value]) => ({ label, value }))
    : []
  return {
    subtitle: [h.rarity, first(h.class), first(h.species), first(h.homeland)].filter(Boolean).join(' · ') || null,
    stats,
    skills: (h.skills ?? []).slice(0, 4).map((s) => ({
      name: s.name,
      type: s.type,
      icon: s.image ?? null,
      text: (s.description ?? '').replace(/\s*\n\s*/g, ' ').trim().slice(0, 260),
    })),
  }
}

export function vhEntities(hunters: VhHunter[], kits?: Map<string, KitTags>): BrowserEntity[] {
  return hunters.map((h) => {
    const cls = first(h.class)
    const preview = vhPreview(h)
    return {
      id: h.id,
      name: h.name,
      href: vhHunterPath(h.id),
      // The game's tall portrait on a torn card (public/vh/cards, cut from the AvatarTallBig art).
      img: `/vh/cards/${h.id}.webp`,
      shape: 'card',
      rarity: h.rarity,
      rarityColor: RARITY_COLORS[h.rarity] ?? '#666',
      caption: `${h.name}${h.title ? `, ${h.title}` : ''} · ${[h.rarity, cls, first(h.species), first(h.homeland)].filter(Boolean).join(' · ')}`,
      flags: noteFlags('voidhunters', h.id),
      group: cls,
      facets: { rarity: h.rarity, class: cls, homeland: first(h.homeland), species: first(h.species), ...kits?.get(h.id) },
      search: [h.title, ...(h.other ?? [])].filter(Boolean).join(' '),
      ...(preview ? { preview, previewHref: `/games/void-hunters/hunter-tier-list?preview=${encodeURIComponent(h.id)}` } : {}),
    }
  })
}

export function vhFilters(hunters: VhHunter[], kits?: Map<string, KitTags>): BrowserFilter[] {
  const opts = (k: 'homeland' | 'species') => [...new Set(hunters.map((h) => first(h[k])).filter((v): v is string => !!v))].sort()
  return [
    { key: 'rarity', label: 'Rarity', param: 'rarity', options: RARITY_ORDER.filter((r) => hunters.some((h) => h.rarity === r)) },
    { key: 'class', label: 'Class', param: 'class', options: [...VH_CLASSES] },
    { key: 'homeland', label: 'Homeland', param: 'homeland', options: opts('homeland') },
    { key: 'species', label: 'Species', param: 'species', options: opts('species') },
    ...(kits ? kitFilterDefs(hunters.map((h) => kits.get(h.id) ?? {})).map((d) => ({ ...d, kit: true })) : []),
  ]
}
