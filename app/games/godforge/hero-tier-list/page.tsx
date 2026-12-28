import Link from 'next/link'
import JsonLd from '@/app/components/JsonLd'
import { breadcrumbLd, GF_CRUMB, itemListLd, pageMeta } from '@/src/lib/seo'
import TierBrowser from '@/src/qgg/components/TierBrowser'
import WorldHero from '@/src/qgg/components/WorldHero'
import { QUANTUM_TIERS, rowsFromTiers } from '@/src/qgg/tiers'
import { ARCHETYPES, gfEntities, gfFilters, gfHeroPath, gfIcon, gfIcons, getGfTieredRoster } from '@/src/gf/lib/heroes'
import { gfComingSoon, getGfBoards } from '@/src/gf/lib/rankings'
import { isUnitIndexable } from '@/src/qgg/notes'

// Tiers can be saved from the Studio editor (Supabase), so re-read them every minute.
export const revalidate = 86400 // admin saves revalidate on demand (src/lib/revalidate-site.ts)

const PATH = '/games/godforge/hero-tier-list'

export const metadata = pageMeta({
  title: 'Godforge Tier List: Every Hero Ranked by Archetype',
  description:
    "Quantum's Godforge tier list and full hero database: every hero ranked S to F within their archetype, filterable by rarity, affinity, allegiance, realm and kit: AoE or single-target damage, heals, debuffs, control and buffs.",
  path: PATH,
})

export default async function GodforgeHeroTierListPage() {
  const [heroes, boards] = await Promise.all([getGfTieredRoster(), getGfBoards()])
  const rows = rowsFromTiers(
    heroes.map((h) => ({ id: h.id, group: h.archetype, tier: h.tier })),
    QUANTUM_TIERS,
    ARCHETYPES,
  )

  // One board per use (overall, PvP, each dungeon); only saved ones reach the live site.
  const tierMaps = boards.map((b) => ({ b, tiers: new Map(b.entries.map((e) => [e.id, e.tier])) }))
  const lists = tierMaps.map(({ b, tiers }) => ({
    id: b.cat.id,
    label: b.cat.label,
    group: b.cat.group,
    title: b.cat.id === 'overall' ? "Quantum's Godforge Tier List" : `Quantum's Godforge Tier List: ${b.cat.label}`,
    blurb:
      b.cat.id === 'overall'
        ? b.status === 'draft' ? 'Each hero’s average tier across the PvP and dungeon lists.' : undefined
        : `${b.cat.boss ? `${b.cat.boss}: ` : ''}${b.cat.blurb}`,
    draft: b.status === 'draft',
    rows: rowsFromTiers(heroes.map((h) => ({ id: h.id, group: h.archetype, tier: tiers.get(h.id) || null })), QUANTUM_TIERS, ARCHETYPES),
  }))
  const useLists = tierMaps.filter(({ b }) => b.cat.id !== 'overall')
  // "Strong in": the lists a hero is S or A+ on.
  const entities = gfEntities(heroes).map((e) => ({
    ...e,
    facets: { ...e.facets, best: useLists.filter(({ tiers }) => ['S', 'A+'].includes(tiers.get(e.id) ?? '')).map(({ b }) => b.cat.label) },
  }))
  const filters = [
    ...(useLists.length
      ? [{
          key: 'best',
          label: 'Strong in',
          param: 'best',
          kit: true,
          note: 'Heroes ranked S or A+ on that list. Pick several to find heroes strong in all of them.',
          options: useLists.map(({ b }) => b.cat.label),
        }]
      : []),
    ...gfFilters(heroes),
  ]
  const soon = gfComingSoon(boards).map((c) => ({ label: c.label, group: c.group }))
  const columns = ARCHETYPES.map((a) => ({ key: a, label: a, icon: gfIcon.archetype(a) }))
  const ranked = QUANTUM_TIERS.flatMap((t) => heroes.filter((h) => h.tier === t && isUnitIndexable('godforge', h.id)))

  return (
    <main>
      <JsonLd
        data={[
          breadcrumbLd([GF_CRUMB, ['Hero Tier List', PATH]]),
          ...(ranked.length ? [itemListLd('Godforge Tier List', ranked.slice(0, 50).map((h) => ({ name: h.name, path: gfHeroPath(h.id) })))] : []),
        ]}
      />
      <WorldHero
        world="godforge"
        overline="Godforge"
        title="Godforge Tier List"
        sub={`All ${heroes.length} heroes, ranked S to F within each archetype. Switch to Grid to browse the whole database, and open any hero for their kit, stats and lore.`}
      />
      <section className="container w-section w-wide">
        <TierBrowser
          entities={entities}
          rows={rows}
          tierOrder={QUANTUM_TIERS}
          columns={columns}
          filters={filters}
          lists={lists.length > 1 ? lists : undefined}
          soonLists={lists.length > 1 ? soon : undefined}
          icons={gfIcons(heroes)}
          storageKey="qgg:gf-heroes-view"
          boardTitle="Quantum's Godforge Tier List"
          searchPlaceholder="Search heroes…"
        />
      </section>
      <section className="container w-section w-prose">
        <h2>How this tier list works</h2>
        <p>
          Heroes are ranked within their archetype (Brawler, Defender, Disruptor, Invoker and Slayer), because a hero
          competes for a team slot with others who do the same job. Rankings reflect how each hero performs within its
          archetype and are updated as beta balance changes and new kits ship. Filters dim heroes that don&apos;t match
          on the board, and remove them in the Grid view.
        </p>
        {useLists.length > 0 && (
          <p>
            Heroes are also ranked for each use: PvP against another player&apos;s team, and every ascension and equipment
            dungeon boss, where the right answer to a mechanic (a cleanse against a debuff-heavy boss, buff theft against a
            boss that feeds on buffs) can lift a hero far above their rarity. Pick a list above the board, or use Strong in
            to find heroes ranked S or A+ for several fights at once.
          </p>
        )}
        <p>
          The kit filters (Damage, Healing, Debuffs, Control, Buffs and Utility) search every hero&apos;s skills, so you can
          build for a boss: who brings AoE DEF Down, who heals the whole team, who destroys Max HP. Debuffs, Control and Buffs
          have a Target switch for single-target, AoE, self or team-wide uses, and picking several shows only heroes with all
          of them. The filters are read from the skill text, so check the hero page before you build around one.
        </p>
        <p>
          Looking for a specific fight? See the <Link prefetch={false} href="/games/godforge/dungeons">dungeon guides</Link>, or the{' '}
          <Link prefetch={false} href="/games/godforge/status-effects">status effect reference</Link>.
        </p>
      </section>
    </main>
  )
}
