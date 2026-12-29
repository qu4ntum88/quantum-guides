import type { MetadataRoute } from 'next'
import fs from 'fs'
import path from 'path'
import { getResolvedHeros, getDataUpdatedISO } from '@/src/dcdl/lib/data'
import { getGuidesList, getPatchNotes } from '@/src/dcdl/lib/content-db'
import { hasFilledTake } from '@/src/dcdl/lib/champion-index'
import { getOfficialTiersUpdatedAt } from '@/src/dcdl/lib/tier-db'
import { PUBLIC_SECTIONS, SHOW_INFOGRAPHICS } from '@/src/lib/siteConfig'
import { getRoster } from '@/src/inv/lib/data'
import { tierListPath, unitPath } from '@/src/inv/lib/constants'
import { getGfHeroSlugs } from '@/src/gf/lib/heroes'
import { SITE_URL } from '@/src/lib/seo'
import { isUnitIndexable } from '@/src/qgg/notes'

// Next serves this file as a static route until the next deploy (its `revalidate`
// is not honoured) or until an admin save calls revalidateSite(). Guides therefore
// live in their own live sitemap, app/guides-sitemap.xml/route.ts, which robots.ts
// lists alongside this one.

type Entry = [path: string, lastModified?: string | null]

// `lastModified` is only set where we know the real date (data-updated.json, the
// CMS, the official tier table). A date that is always "now" teaches Google to
// ignore the field entirely.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [allGuides, patchNotes, tiersSavedAt] = await Promise.all([
    getGuidesList('all').catch(() => []),
    getPatchNotes().catch(() => []),
    getOfficialTiersUpdatedAt().catch(() => null),
  ])
  const guides = allGuides.filter((g) => g.game === 'dcdl')
  const reviewed = new Set(guides.map((g) => g.id)) // approved guides only
  const invGuides = allGuides.filter((g) => g.game === 'invokers')
  const gfGuides = allGuides.filter((g) => g.game === 'godforge')
  const vhGuides = allGuides.filter((g) => g.game === 'voidhunters')
  const tiers = tiersSavedAt?.slice(0, 10) ?? null
  const latest = (...dates: (string | null | undefined)[]) =>
    dates.filter((d): d is string => !!d).sort().pop() ?? null

  const D = '/games/dc-dark-legion'
  const entries: Entry[] = [
    ['/', latest(tiers, getDataUpdatedISO('heros.json', 'legacy.json'), guides[0]?.pubDate)],
    ['/about'],
    ['/contact'],
    ['/privacy-policy'],
    ['/terms'],
    ['/disclaimer'],
    ['/cookies'],
    [`${D}/guides`, latest(guides[0]?.pubDate, patchNotes[0]?.publishedAt, getDataUpdatedISO('game-info.json'))],
    [`${D}/champion-tier-list`, latest(tiers, getDataUpdatedISO('heros.json'))],
    [`${D}/legacy-tier-list`, latest(tiers, getDataUpdatedISO('legacy.json'))],
    [`${D}/best-teams`, getDataUpdatedISO('best-teams.json', 'heros.json')],
    [`${D}/combat-cycle`, getDataUpdatedISO('combat-cycle.json', 'heros.json')],
    [`${D}/supreme-commander`, getDataUpdatedISO('supreme-commander.json')],
    [`${D}/event-history`, getDataUpdatedISO('event-history.json')],
    [`${D}/base-skins`, getDataUpdatedISO('base-skins.json', 'base-skins-notes.json')],
    [`${D}/ship-combat-guides`],
    ...(SHOW_INFOGRAPHICS ? [[`${D}/infographics`, getDataUpdatedISO('infographics.json', 'shards-per-star.json')] as Entry] : []),
    // Only champions with a published review or a filled-out take (the rest are noindex, see heros/[id]/page.tsx).
    ...getResolvedHeros()
      .filter((h) => (h.reviewGuide && reviewed.has(h.reviewGuide)) || hasFilledTake(h.quantumsTake))
      .map((h): Entry => [`${D}/heros/${h.id}`, getDataUpdatedISO('heros.json', `${h.id}.json`)]),
  ]

  // Void Hunters: hub, hunter database, status effects, and every hunter page.
  if (PUBLIC_SECTIONS.voidHunters) {
    entries.push(['/games/void-hunters/guides', vhGuides[0]?.pubDate], ['/games/void-hunters/hunter-tier-list'])
    try {
      const hunters = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'src/vh/data/hunters.json'), 'utf8')
      ) as { id: string }[]
      // unit pages are listed only once Quantum has written a take (see isUnitIndexable)
      entries.push(...hunters.filter((h) => isUnitIndexable('voidhunters', h.id)).map((h): Entry => [`/games/void-hunters/hunters/${h.id}`]))
    } catch {}
  }

  // Godforge: hub, database, tier list, status effects, dungeons, and every hero/dungeon page.
  if (PUBLIC_SECTIONS.godforge) {
    const G = '/games/godforge'
    entries.push([G, gfGuides[0]?.pubDate], [`${G}/hero-tier-list`])
    entries.push(...getGfHeroSlugs().filter((s) => isUnitIndexable('godforge', s)).map((s): Entry => [`${G}/heroes/${s}`]))
    // Dungeon pages are noindex until rebuilt on our own data (see dungeons/[slug]/page.tsx).
  }

  // Invokers: hub, guides, both tier lists (overall + one per boss), status effects, every unit page.
  if (PUBLIC_SECTIONS.invokers) {
    const inv = getDataUpdatedISO('inv/roster.json', 'inv/tier-lists.json')
    entries.push(['/games/invokers/guides', latest(inv, invGuides[0]?.pubDate)])
    for (const kind of ['Invoker', 'Titan'] as const) {
      // the per-boss lists are the game's official rankings shown as-is, so they stay out (noindex)
      entries.push([tierListPath(kind), inv])
    }
    entries.push(...getRoster().filter((u) => isUnitIndexable('invokers', u.slug)).map((u): Entry => [unitPath(u.kind, u.slug), inv]))
  }

  return entries.map(([p, lastModified]) => ({
    url: `${SITE_URL}${p === '/' ? '' : p}`,
    ...(lastModified ? { lastModified } : {}),
  }))
}
