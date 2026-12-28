import Link from 'next/link'
import { notFound } from 'next/navigation'
import JsonLd from '@/app/components/JsonLd'
import { breadcrumbLd, INV_CRUMB, itemListLd, monthYear } from '@/src/lib/seo'
import TierBrowser from '@/src/qgg/components/TierBrowser'
import WorldHero from '@/src/qgg/components/WorldHero'
import { boardColumns, boardFor, browserEntities, browserFilters, getIcons, listLinks } from '../lib/board'
import { getInvUpdatedISO, getRoster, getTierLists, isModeList, type Kind } from '../lib/data'
import { TIERS, tierListPath, unitPath } from '../lib/constants'
import { getQuantumEpicRare, getQuantumOverall, isEpicRare } from '../lib/quantum-tiers'
import { isUnitIndexable } from '@/src/qgg/notes'

// Banner art: a released Titan for each board.
const BANNER: Record<Kind, string> = {
  Invoker: '/invokers/units/titans/litria/full.webp',
  Titan: '/invokers/units/titans/baggodal/full.webp',
}

const plural = (k: Kind) => (k === 'Titan' ? 'Titans' : 'Invokers')

export function tierListTitle(kind: Kind, listId: string) {
  const when = monthYear(getInvUpdatedISO())
  if (listId === 'overall') {
    return kind === 'Titan'
      ? `Invokers: Titan Legacy Titan Tier List${when ? ` (${when})` : ''}`
      : `Invokers: Titan Legacy Tier List${when ? ` (${when})` : ''}: All Invokers Ranked`
  }
  const boss = getTierLists(kind).find((l) => l.id === listId)?.boss ?? listId
  return `${boss} ${kind} Tier List: Best ${plural(kind)} for ${boss} | Invokers: Titan Legacy`
}

export function tierListDescription(kind: Kind, listId: string) {
  const n = getRoster().filter((u) => u.kind === kind).length
  const bosses = getTierLists(kind).filter((l) => !isModeList(l.id)).length
  if (listId === 'overall') {
    return kind === 'Titan'
      ? `All ${n} Titans in Invokers: Titan Legacy ranked: an overall tier across ${bosses} boss tier lists, plus the full Titan database with stats, skills and bound effects.`
      : `All ${n} Invokers in Invokers: Titan Legacy ranked by role, overall and for ${bosses} bosses, Campaign and PvP, plus a searchable Invoker database by element, class, faction and rarity.`
  }
  const boss = getTierLists(kind).find((l) => l.id === listId)?.boss ?? listId
  return `The best ${plural(kind)} for ${boss} in Invokers: Titan Legacy, ranked S+ to ${kind === 'Titan' ? 'D' : 'E'} by role, with every ${kind === 'Titan' ? 'Titan' : 'Invoker'}'s skills and stats one click away.`
}

export default async function TierListPage({ kind, listId }: { kind: Kind; listId: string }) {
  // Quantum's own overall ranking (Site Admin → Invokers → Tier Lists) replaces the boss-list average once saved.
  const quantum = listId === 'overall' ? await getQuantumOverall(kind) : null
  const rows = boardFor(kind, listId, quantum)
  if (!rows) notFound()
  const lists = listLinks(kind)
  // Quantum's Epics & Rares ranking is its own view on the Overall page, once he has saved it.
  const epicRare = listId === 'overall' ? await getQuantumEpicRare(kind) : null
  const units = browserEntities(kind)
  const columns = boardColumns(kind)
  const boss = listId === 'overall' ? null : lists.find((l) => l.id === listId)!.boss
  const path = tierListPath(kind, listId)
  const updated = getInvUpdatedISO()
  // Invoker lists are our own ratings; Titan lists are the game's.
  const own = kind === 'Invoker'
  // Not every list exists for both kinds (Campaign and PvP are Invokers only).
  const otherKind: Kind = own ? 'Titan' : 'Invoker'
  const otherList = boss && getTierLists(otherKind).some((l) => l.id === listId) ? listId : 'overall'

  // Top of the board, for the summary text and the ItemList structured data.
  const ranked = rows.flatMap((r) => r.groups.flatMap((g) => g.members.map((s) => ({ s, tier: r.tier, role: g.role }))))
  const name = new Map(units.map((u) => [u.id, u.name]))
  const topByRole = columns
    .map(({ key: role }) => ({ role, top: ranked.filter((x) => x.role === role).slice(0, 3) }))
    .filter((x) => x.top.length)

  const indexable = ranked.filter((x) => isUnitIndexable('invokers', x.s))

  const heading = boss
    ? `${boss} ${kind} Tier List`
    : kind === 'Titan' ? 'Titan Tier List' : 'Invoker Tier List'

  return (
    <main>
      <JsonLd
        data={[
          breadcrumbLd([
            INV_CRUMB,
            [kind === 'Titan' ? 'Titan Tier List' : 'Invoker Tier List', tierListPath(kind, 'overall')],
            ...(boss ? [[boss, path] as [string, string]] : []),
          ]),
          ...(indexable.length
            ? [itemListLd(heading, indexable.slice(0, 50).map((x) => ({ name: name.get(x.s) ?? x.s, path: unitPath(kind, x.s) })))]
            : []),
        ]}
      />
      <WorldHero
        world="invokers"
        overline="Invokers: Titan Legacy"
        title={heading}
        art={BANNER[kind]}
        note={updated ? `Updated ${monthYear(updated)}` : null}
        sub={
          boss
              ? isModeList(listId)
                ? `Every Invoker ranked for ${boss}, grouped by role.`
                : `Who to bring against ${boss}: every ${kind === 'Titan' ? 'Titan' : 'Invoker'} ranked for this boss, grouped by role.`
              : own
                ? `All ${units.length} Invokers ranked by role. Pick a boss, Campaign or PvP to see its own list, or switch to Grid to browse the whole database.`
              : quantum
                ? `Quantum's overall ranking of all ${units.length} ${plural(kind)}. Pick a boss to see the game's own list for that fight.`
                : `All ${units.length} Titans ranked. The overall tier combines each Titan's placements on all ${lists.length} boss tier lists; pick a boss to see its own list.`
        }
      />

      <section className="container w-section w-wide">
        <TierBrowser
          entities={units}
          rows={rows}
          subset={epicRare ? {
            label: 'Epics & Rares',
            title: `Epic & Rare ${heading}`,
            ids: getRoster().filter((u) => u.kind === kind && isEpicRare(u)).map((u) => u.slug),
            rows: epicRare,
          } : undefined}
          tierOrder={TIERS}
          columns={columns}
          filters={browserFilters(kind)}
          icons={getIcons()}
          storageKey={`qgg:inv-${kind === 'Titan' ? 'titans' : 'invokers'}-view`}
          boardTitle={heading}
          boardNote={updated ? `Updated ${monthYear(updated)}` : null}
          searchPlaceholder={`Search ${plural(kind)} or effects…`}
          listNav={{
            label: 'Tier list for',
            items: [
              { href: tierListPath(kind, 'overall'), label: 'Overall', active: listId === 'overall' },
              ...lists.map((l) => ({ href: tierListPath(kind, l.id), label: l.boss, active: l.id === listId })),
            ],
          }}
        />
      </section>

      <section className="container w-section w-prose">
        <h2>{boss ? `Best ${plural(kind)} for ${boss}` : `Best ${plural(kind)} right now`}</h2>
        <ul>
          {topByRole.map(({ role, top }) => (
            <li key={role}>
              <strong>{role}:</strong>{' '}
              {top.map((x, i) => (
                <span key={x.s}>
                  {i > 0 && ', '}
                  <Link
                    prefetch={false}
                    href={isUnitIndexable('invokers', x.s) ? unitPath(kind, x.s) : `${tierListPath(kind, 'overall')}?preview=${encodeURIComponent(x.s)}`}
                  >
                    {name.get(x.s)}
                  </Link>{' '}({x.tier})
                </span>
              ))}
            </li>
          ))}
        </ul>
        <h2>How this tier list works</h2>
        <p>
          Invokers: Titan Legacy has a separate ranking for each boss, because a pick that shreds one boss can be dead
          weight against another.{' '}
          {own
            ? `These are Quantum Game Guides' ratings, built from each Invoker's skills, control tolerances, rarity and team fit and checked against other community tier lists. ${boss ? `This page is the ${boss} list; use the links above the board to compare it with the others.` : 'The Overall list weighs the boss fights, Campaign and PvP.'} They are a starting point and will move as we play more.`
            : boss
              ? `This page is the ${boss} list, the game's official one, shown as published. Use the boss links above the board to compare it with the others, or the Overall list for a general ranking.`
              : quantum
                ? `The Overall list is Quantum's own ranking from playing the game, on the same S+ to E scale. The boss lists are the game's official ones, shown as published.`
                : `The Overall list scores each placement (S+ = 7 down to E = 0) and averages it across every boss list the Titan appears on. Averaging pulls everyone toward the middle, so the overall tiers are then handed out in the same proportions the boss lists use: the top scorers get S+, and so on down.`}{' '}
          Filters dim anything that doesn&apos;t match on the board, and remove it in the Grid view. The kit filters
          (Damage, Healing, Debuffs, Control, Buffs and Utility) search every skill, with a Target switch for single-target,
          AoE, self or team-wide uses; picking several shows only units with all of them.
        </p>
        <p>
          {kind === 'Titan' ? (
            <>Looking for Invokers instead? See the <Link prefetch={false} href={tierListPath('Invoker', listId)}>{boss ? `${boss} Invoker tier list` : 'Invoker tier list'}</Link>.</>
          ) : (
            <>Pair them with the right Titan: see the <Link prefetch={false} href={tierListPath('Titan', otherList)}>{otherList !== 'overall' ? `${boss} Titan tier list` : 'Titan tier list'}</Link>.</>
          )}
        </p>
      </section>
    </main>
  )
}
