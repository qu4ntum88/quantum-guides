import Link from 'next/link'
import JsonLd from '@/app/components/JsonLd'
import { breadcrumbLd, itemListLd, pageMeta, VH_CRUMB } from '@/src/lib/seo'
import TierBrowser from '@/src/qgg/components/TierBrowser'
import WorldHero from '@/src/qgg/components/WorldHero'
import { QUANTUM_TIERS, rowsFromTiers } from '@/src/qgg/tiers'
import { getVhKitTags, getVhTieredRoster, VH_CLASSES, vhEntities, vhFilters, vhHunterPath } from '@/src/vh/lib/hunters'
import { isUnitIndexable } from '@/src/qgg/notes'
import { getVhBoards } from '@/src/vh/lib/rankings'

// Tiers can be saved from the Studio editor (Supabase), so re-read them every minute.
export const revalidate = 86400 // admin saves revalidate on demand (src/lib/revalidate-site.ts)

const PATH = '/games/void-hunters/hunter-tier-list'

export const metadata = pageMeta({
  title: 'Void Hunters Tier List: Every Hunter Ranked by Class',
  description:
    "Quantum's Void Hunters tier list and hunter database: every hunter ranked S to F within their class, filterable by rarity, homeland, species and what their kits do, with a page for each hunter's skills and lore.",
  path: PATH,
})

export default async function VoidHuntersTierListPage() {
  const [hunters, boards] = await Promise.all([getVhTieredRoster(), getVhBoards()])
  const { kits, icons } = await getVhKitTags(hunters)
  const rows = rowsFromTiers(
    hunters.map((h) => ({ id: h.id, group: h.class?.[0] ?? null, tier: h.tier })),
    QUANTUM_TIERS,
    VH_CLASSES,
  )
  // One board per use beside the overall list; only saved ones reach the live site.
  const lists = [
    { id: 'overall', label: 'Overall', group: 'Lists', title: "Quantum's Void Hunters Tier List", rows },
    ...boards.map((b) => {
      const tiers = new Map(b.entries.map((e) => [e.id, e.tier]))
      return {
        id: b.cat.id,
        label: b.cat.label,
        group: 'Lists',
        title: `Quantum's Void Hunters Tier List: ${b.cat.label}`,
        blurb: b.cat.blurb,
        draft: b.status === 'draft',
        rows: rowsFromTiers(hunters.map((h) => ({ id: h.id, group: h.class?.[0] ?? null, tier: tiers.get(h.id) || null })), QUANTUM_TIERS, VH_CLASSES),
      }
    }),
  ]
  const ranked = QUANTUM_TIERS.flatMap((t) => hunters.filter((h) => h.tier === t && isUnitIndexable('voidhunters', h.id)))

  return (
    <main>
      <JsonLd
        data={[
          breadcrumbLd([VH_CRUMB, ['Hunter Tier List', PATH]]),
          ...(ranked.length ? [itemListLd('Void Hunters Tier List', ranked.map((h) => ({ name: h.name, path: vhHunterPath(h.id) })))] : []),
        ]}
      />
      <WorldHero
        world="voidhunters"
        overline="Void Hunters"
        title="Void Hunters Tier List"
        sub={`All ${hunters.length} hunters, ranked S to F within each class. Switch to Grid to browse the database, and open any hunter for their skills, upgrades and lore.`}
      />
      <section className="container w-section w-wide">
        <TierBrowser
          entities={vhEntities(hunters, kits)}
          rows={rows}
          tierOrder={QUANTUM_TIERS}
          columns={VH_CLASSES.map((c) => ({ key: c, label: c }))}
          filters={vhFilters(hunters, kits)}
          icons={icons}
          lists={lists.length > 1 ? lists : undefined}
          storageKey="qgg:vh-hunters-view"
          boardTitle="Quantum's Void Hunters Tier List"
          searchPlaceholder="Search hunters or traits…"
        />
      </section>
      <section className="container w-section w-prose">
        <h2>How this tier list works</h2>
        <p>
          Hunters are ranked within their class (Attacker, Balanced, Support and Tank), because each class fills a
          different job in a squad. Rankings are updated as playtest balance changes ship and each hunter is evaluated
          in squad play. Filters dim hunters that don&apos;t match on the board, and remove them in the Grid view.
        </p>
        <p>
          The kit filters (Damage, Healing, Debuffs, Control, Buffs and Utility) search every hunter&apos;s skills: AoE or
          single-target damage, who heals the squad, who inflicts Stun or Fear, who dispels. Debuffs, Control and Buffs have a
          Target switch for single-target, AoE, self or team-wide uses, and picking several shows only hunters with all of
          them. The filters are read from the skill text, so check the hunter page before you build around one.
        </p>
        {boards.length > 0 && (
          <p>
            Hunters are also ranked for each use: {boards.map((b) => b.cat.label).join(', ')}. Pick a list above the board.
          </p>
        )}
        <p>
          New to the game? Start at the <Link prefetch={false} href="/games/void-hunters/guides">Void Hunters hub</Link>, or look up any
          effect in the <Link prefetch={false} href="/games/void-hunters/status-effects">status effect reference</Link>.
        </p>
      </section>
    </main>
  )
}
