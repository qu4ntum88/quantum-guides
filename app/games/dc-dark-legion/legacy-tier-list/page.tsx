import Link from 'next/link'
import { getDataLastUpdated } from '@/src/dcdl/lib/data'
import { getOfficialLegacyResolved, getOfficialTiersUpdatedAt, TIERS } from '@/src/dcdl/lib/tier-db'
import LegacyGrid from '@/src/dcdl/components/LegacyGrid'
import HowIRank from '@/src/dcdl/components/tier/HowIRank'
import { LegacyPopupProvider, type PopupPiece } from '@/src/dcdl/components/legacy/LegacyPopup'
import LegacyTable, { type LegacyTableRow } from '@/src/dcdl/components/legacy/LegacyTable'
import LegacyTakes from '@/src/dcdl/components/legacy/LegacyTakes'
import { LEGACY_QUALITY, type LegacyDetails } from '@/src/dcdl/components/legacy/LegacyDetail'
import { getAllLegacyDetails } from '@/src/dcdl/lib/legacy-details'
import { getAllEntityHistory } from '@/src/dcdl/lib/history-db'
import { getResolvedHeros } from '@/src/dcdl/lib/data'
import { legacyHref, legacyOwner } from '@/src/dcdl/lib/legacy-links'
import JsonLd from '@/app/components/JsonLd'
import { pageMeta, monthYear, breadcrumbLd, itemListLd, DCDL_CRUMB } from '@/src/lib/seo'
import '../../godforge/game.css'
import '@/src/dcdl/components/legacy/legacy-detail.css'

// Official tiers are read from Supabase, so pick up Studio edits within a minute.
export const revalidate = 86400 // admin saves revalidate on demand (src/lib/revalidate-site.ts)

const PATH = '/games/dc-dark-legion/legacy-tier-list'

/** "+48% ATK, +36% Energy Gain Bonus" at the highest star. */
function maxEffects(d: LegacyDetails | undefined): string | null {
  const g = d?.gearEffects
  const top = g?.rows[g.rows.length - 1]
  if (!g || !top) return null
  return g.stats.map((s, i) => `+${top[i + 1]} ${s.replace(/ %$/, '')}`).join(', ')
}

export async function generateMetadata() {
  const savedAt = await getOfficialTiersUpdatedAt()
  const month = monthYear(savedAt ?? getDataLastUpdated('legacy.json'))
  return pageMeta({
    title: `DC: Dark Legion Legacy Tier List${month ? ` (${month})` : ''}: Every Piece Ranked`,
    description:
      `Every DC: Dark Legion legacy piece ranked S+ to D by Quantum and Tyvokka${month ? `, updated ${month}` : ''}, ` +
      'with F2P and new-player picks. See Gear Effects at every star, skill upgrades and which champions use each piece.',
    path: PATH,
  })
}

export default async function LegacyPage() {
  const [legacyPieces, savedAt, history] = await Promise.all([
    getOfficialLegacyResolved(),
    getOfficialTiersUpdatedAt(),
    getAllEntityHistory('dcdl', 'legacy'),
  ])
  const details = getAllLegacyDetails(legacyPieces.map((l) => l.id))
  const heroById = new Map(getResolvedHeros().map((h) => [h.id, h]))
  const champ = (id: string) => {
    const h = heroById.get(id)
    return h ? { id: h.id, name: h.name, image: h.imageHeadshot ?? null } : null
  }
  // Slim copies for the client: the pop-up and table don't need each champion's whole kit.
  const popupPieces: PopupPiece[] = legacyPieces.map(({ champions, ...l }) => {
    const ownerId = legacyOwner(l.id)
    return {
      ...l,
      owner: ownerId ? champ(ownerId) : null,
      champions: champions.map((h) => ({ id: h.id, name: h.name, image: h.imageHeadshot ?? null })),
    }
  })
  const lastUpdated = savedAt
    ? new Date(savedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : getDataLastUpdated('legacy.json')
  const rankOf = (t?: string) => { const i = (TIERS as readonly string[]).indexOf(t ?? ''); return i === -1 ? TIERS.length : i }
  const ranked = [...legacyPieces].sort((a, b) => rankOf(a.tier) - rankOf(b.tier))
  const tableRows: LegacyTableRow[] = popupPieces.map((p) => ({
    id: p.id,
    name: p.name,
    image: p.image ?? null,
    tier: p.tier ?? null,
    rank: p.rank || (details[p.id] ? LEGACY_QUALITY[details[p.id].quality] ?? null : null),
    owner: p.owner ? { id: p.owner.id, name: p.owner.name } : null,
    classes: details[p.id]?.classes ?? [],
    maxEffects: maxEffects(details[p.id]),
    champions: p.champions.filter((c) => c.id !== p.owner?.id).map(({ id, name }) => ({ id, name })),
  }))

  return (
    <main>
      <JsonLd
        data={[
          breadcrumbLd([DCDL_CRUMB, ['Legacy Tier List', PATH]]),
          itemListLd('DC: Dark Legion Legacy Tier List', ranked.map((l) => ({ name: l.name, path: legacyHref(l.id) }))),
        ]}
      />
      <section className="gh-hero" style={{ '--game-accent': '#4f8ef7' } as React.CSSProperties}>
        <div className="container">
          <p className="gh-overline">Legacy Pieces</p>
          <h1 className="gh-hero-title">DC: Dark Legion Legacy Tier List</h1>
          <p className="gh-hero-sub">
            Every legacy piece, ranked by Quantum &amp; Tyvokka, plus F2P and New Player brackets. Filter to highlight,
            or switch to Grid to sort.
          </p>
          <div className="gh-hero-divider" />
          <div style={{ marginTop: '1rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {lastUpdated && (
              <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.38)', fontFamily: 'monospace' }}>Updated: {lastUpdated}</span>
            )}
            <Link prefetch={false} href="/games/dc-dark-legion/legacy/community-tier" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--gold)', fontSize: '0.82rem', textDecoration: 'none', opacity: 0.9 }}>
              <img src="/images/site/JLD.png" alt="" style={{ height: '1.5rem', objectFit: 'contain' }} />
              Community Voted Tier Rankings →
            </Link>
          </div>
        </div>
      </section>
      <LegacyPopupProvider pieces={popupPieces} details={details} history={history}>
      <section style={{ padding: '2rem 0 0' }}>
        <div className="container legacy-intro">
          <h2>How legacy pieces work</h2>
          <p>
            Legacy pieces are the gear-like items each champion equips in DC: Dark Legion. Every piece has a rarity
            (Mythic, Legendary or Epic), a set of classes that can equip it, Gear Effects that raise stats such as ATK or
            HP, and skills. Stars raise both: a piece goes from Unlock through five bands of five stars (White, Blue,
            Purple, Yellow and Red), and its Gear Effects and skills grow at set stars along the way.
          </p>
          <p>
            <strong>Unique pieces</strong> belong to one champion. Their Exclusive skill only works on that champion,
            which is why many champions play far better once they have theirs, and each one is covered in full on its
            champion&apos;s page. <strong>Shared pieces</strong> have no owner and are the flexible options for any
            champion of a class that can equip them.
          </p>
          <p>
            Where to start: a unique piece is usually the best upgrade for a champion you are building around, if you can
            afford the Magic Eyes. Until then, fill the slot with the highest-ranked shared piece that champion&apos;s class
            can equip. The F2P and New Players rows show the pieces that are realistic without spending. Click any piece
            for its Gear Effects at every star, both skills and how each upgrades, and which champions it is recommended for.
          </p>
        </div>
      </section>
      <section style={{ padding: '1.5rem 0 2rem' }}>
        <div className="container">
          <p style={{ fontSize: '0.78rem', color: '#888', marginBottom: '0.5rem' }}>
            Click a legacy piece for its Gear Effects at every star, both skills and how they upgrade, and who can equip it.
            Community votes live on the{' '}
            <Link prefetch={false} href="/games/dc-dark-legion/legacy/community-tier" style={{ color: 'var(--gold)' }}>
              Justice League of Discord community voted tier ranking page
            </Link>.
          </p>
          <div className="flex flex-col items-center justify-start gap-12 py-4 text-white md:px-4">
              <LegacyGrid
                // the board shows no takes, so they stay out of its payload
                legacyPieces={legacyPieces.map((l) => ({ ...l, quantumsTake: undefined }))}
                dateLine={lastUpdated ? `Updated ${lastUpdated}` : undefined}
              />
          </div>
          <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#888', fontStyle: 'italic' }}>
            <strong style={{ color: '#aaa', fontStyle: 'normal' }}>Note:</strong> This Legacy Piece tier list is a collaboration with Tyvokka.
          </p>
        </div>
      </section>
      <HowIRank list="legacy" />
      <section style={{ padding: '0 0 2rem' }}>
        <div className="container">
          <div className="legacy-intro">
            <h2>Every legacy piece at a glance</h2>
            <p>Sort by tier, rarity or owner. Click a piece for its full details.</p>
          </div>
          <LegacyTable rows={tableRows} />
        </div>
      </section>
      <LegacyTakes
        tiers={TIERS}
        takes={ranked.filter((l) => l.quantumsTake).map((l) => ({ id: l.id, name: l.name, image: l.image ?? null, tier: l.tier ?? null, take: l.quantumsTake! }))}
      />
      </LegacyPopupProvider>
    </main>
  )
}
