import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getResolvedHeros, getResolvedLegacy } from '@/src/dcdl/lib/data'
import { hasFilledTake, isSunsetChampion } from '@/src/dcdl/lib/champion-index'
import LegacyPieceBox from '@/src/dcdl/components/LegacyPieceBox'
import VotingWidget from '@/src/dcdl/components/VotingWidget'
import PageTierBadges from '@/src/dcdl/components/PageTierBadges'
import RarityBadge from '@/src/dcdl/components/RarityBadge'
import { PageEntryBadges } from '@/src/dcdl/components/EntryBadges'
import type { LegacyResolved } from '@/src/dcdl/lib/data'
import SynergyTooltip from '@/src/dcdl/components/SynergyTooltip'
import AbilityKit from '@/src/dcdl/components/AbilityKit'
import TakeBody from '@/src/dcdl/components/TakeBody'
import ExpandableTake from '@/src/dcdl/components/ExpandableTake'
import ChampionGameData, { type ChampionGameDataProps, type CalcSkin } from '@/src/dcdl/components/champion/ChampionGameData'
import { getBaseSkins, CALC_STAT, formatBonus } from '@/src/dcdl/lib/base-skins'
import StrategyGuide, { type InGameGuide } from '@/src/dcdl/components/champion/StrategyGuide'
import EntityHistory from '@/src/dcdl/components/history/EntityHistory'
import ChampionEventStrip from '@/src/dcdl/components/history/ChampionEventStrip'
import { getEntityHistory } from '@/src/dcdl/lib/history-db'
import SignatureLegacy, { type SignaturePiece } from '@/src/dcdl/components/champion/SignatureLegacy'
import { getLegacyDetails } from '@/src/dcdl/lib/legacy-details'
import { uniquePiecesOf } from '@/src/dcdl/lib/legacy-links'
import '@/src/dcdl/components/legacy/legacy-detail.css'
import { getGuide } from '@/src/dcdl/lib/content-db'
import { getOfficialHeros, getTierChanges } from '@/src/dcdl/lib/tier-db'
import { fmtDay } from '@/src/lib/guide-dates'
import championUpdated from '@/src/dcdl/data/champion-updated.json'
import Shots from '@/src/dcdl/components/Shots'
import { championShot } from '@/src/dcdl/lib/screenshots'
import FoldHashOpener from '@/src/dcdl/components/FoldHashOpener'
import '@/src/dcdl/components/fold.css'
import '@/src/dcdl/components/champion/take-facts.css'
import { getChampionTimeline } from '@/src/dcdl/lib/event-history'
import JsonLd from '@/app/components/JsonLd'
import { breadcrumbLd, DCDL_CRUMB } from '@/src/lib/seo'
import fs from 'fs'
import path from 'path'

// Base skins' owned and equipped bonuses for the Stat Calculator, oldest first (the order
// players unlock them). Equipped bonuses that aren't one of the four base stats (Physical DMG,
// Crit Rate, …) are passed as labels only.
const isCalc = (b: { key: string; pct: boolean }) => b.pct && !!CALC_STAT[b.key]
const CALC_SKINS: CalcSkin[] = getBaseSkins()
  .sort((a, b) => a.order - b.order)
  .map((s) => ({
    id: s.id, name: s.name, icon: s.icon,
    bonuses: s.owned.filter(isCalc).map((b) => ({ stat: CALC_STAT[b.key], value: b.value })),
    equipped: s.equipped.filter(isCalc).map((b) => ({ stat: CALC_STAT[b.key], value: b.value })),
    equippedOther: s.equipped.filter((b) => !isCalc(b)).map((b) => `${formatBonus(b)} ${b.stat}`),
  }))
  .filter((s) => s.bonuses.length || s.equipped.length || s.equippedOther.length)

// Game-data extras (stats, Force talents, lore) live one file per champion, written by
// scripts/sync-dcdl-kits.mjs; read only this champion's file at build time.
function readGameData(id: string): (ChampionGameDataProps & { guide?: InGameGuide }) | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/dcdl/data/game/champions', `${id}.json`), 'utf8'))
  } catch {
    return null
  }
}
import '../abilities.css'

export function generateStaticParams() {
  return getResolvedHeros().map((h) => ({ id: h.id }))
}

// Unique per-champion metadata, assembled only from existing champion data
// (no invented copy). Keeps each of the ~69 champion pages distinct for search
// engines instead of inheriting the generic site title/description.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const hero = (await getOfficialHeros()).find((h) => h.id === id)
  if (!hero) return {}

  const canonical = `/games/dc-dark-legion/heros/${hero.id}`

  // Build a factual description from fields that are actually present.
  let desc = `${hero.name} is a`
  if (hero.rarity) desc += ` ${hero.rarity}`
  desc += ` ${hero.class} champion in DC: Dark Legion`
  if (hero.damageType) desc += ` dealing ${hero.damageType} damage`
  if (hero.gameModes && hero.gameModes.length > 0) desc += `, best used in ${hero.gameModes.join(', ')}`
  desc += '.'
  if (hero.tier) desc += ` Quantum's tier rating: ${hero.tier}.`
  desc += ' Skills, base stats, Force talents, recommended legacy pieces and community tier votes.'

  // AdSense "low value content": a champion page is mostly game text until Quantum has written
  // about the champion (a published review or a filled-out take), so it stays out of search
  // until then (still public and linked). See champion-index.ts.
  const review = hero.reviewGuide ? await getGuide(hero.reviewGuide).catch(() => null) : null

  // The share image comes from ./opengraph-image.tsx.
  return {
    title: `${hero.name} — DC: Dark Legion Tier & Guide | Quantum Game Guides`,
    ...(review || hasFilledTake(hero.quantumsTake) ? {} : { robots: { index: false, follow: true } }),
    description: desc,
    alternates: { canonical },
    openGraph: {
      title: `${hero.name} — DC: Dark Legion`,
      description: desc,
      url: canonical,
      type: 'article',
    },
  }
}

const G = ({ children }: { children: React.ReactNode }) => (
  <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{children}</span>
)

export default async function HeroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Same tier source as the tier list (Supabase first, heros.json fallback), so the badge,
  // the take card and the list never disagree between a tier save and the next commit.
  const allHeros = (await getOfficialHeros()).slice().sort((a, b) => a.name.localeCompare(b.name))
  const hero = allHeros.find((h) => h.id === id)
  if (!hero) return notFound()

  // Keep Prev / Next cycling among active champions so browsing doesn't step into archived pre-ascension pages.
  const navHeros = isSunsetChampion(hero.quantumsTake)
    ? allHeros
    : allHeros.filter((h) => !isSunsetChampion(h.quantumsTake))
  const idx = navHeros.indexOf(hero)
  const prevHero = navHeros[(idx - 1 + navHeros.length) % navHeros.length]
  const nextHero = navHeros[(idx + 1) % navHeros.length]

  const classSrc = '/dcdl/role_images/' + hero.class + '.png'
  const firstName = hero.name.split('(')[0].trim()

  // Absent for a champion the export couldn't match; those sections then don't render.
  const gameData = readGameData(hero.id)
  const history = await getEntityHistory('dcdl', 'champion', hero.id)
  // The full review guide, linked only once it is approved (getGuide returns approved guides only).
  const review = hero.reviewGuide ? await getGuide(hero.reviewGuide).catch(() => null) : null

  // Dated tier moves (official_tier_history, logged since 2026-12-05). An older previousTier has no date.
  const lastMove = ((await getTierChanges('champion')).get(hero.id) ?? []).find((c) => c.from && c.to === hero.tier) ?? null
  const tierNote = lastMove
    ? ` (moved from ${lastMove.from} on ${fmtDay(lastMove.date)})`
    : hero.previousTier && hero.previousTier !== hero.tier ? ` (previously ${hero.previousTier})` : ''
  // "Last updated": the last commit that changed this champion's data (champion-updated.json,
  // kept by the commit hook) or a later tier move saved on the site.
  const lastUpdated = [(championUpdated as Record<string, string>)[hero.id], lastMove?.date]
    .filter((d): d is string => !!d).sort().pop() ?? null

  // This champion's unique legacy piece(s), shown in full in the Signature Legacy Piece section.
  const allLegacy = getResolvedLegacy()
  const signature: SignaturePiece[] = await Promise.all(
    uniquePiecesOf(hero.id)
      .map((pid) => allLegacy.find((l) => l.id === pid))
      .filter((l): l is NonNullable<typeof l> => !!l)
      .map(async (piece) => ({
        piece,
        details: getLegacyDetails(piece.id),
        history: await getEntityHistory('dcdl', 'legacy', piece.id),
        alsoUsedBy: piece.champions.filter((h) => h.id !== hero.id),
      })),
  )

  const linkedAscended = hero.ascendsTo ? (allHeros.find((h) => h.id === hero.ascendsTo) ?? null) : null
  const linkedBase = hero.ascendedFrom ? (allHeros.find((h) => h.id === hero.ascendedFrom) ?? null) : null

  const shot = championShot(hero.id, hero.name)

  // "Jump to" bar: one link per section this champion actually has.
  const timeline = getChampionTimeline(hero.id)
  const jump: [string, string][] = [
    ['take', "Quantum's Take"],
    ...(shot ? [['in-game', 'In Game'] as [string, string]] : []),
    ...((hero.ultimate || (hero.skills ?? []).length) ? [['abilities', 'Abilities'] as [string, string]] : []),
    ...(signature.length ? [['legacy', 'Signature Legacy'] as [string, string]] : []),
    ...(gameData?.guide ? [['strategy-guide', 'Strategy Guide'] as [string, string]] : []),
    ...(gameData && (gameData.curves || gameData.talents?.length) ? [['stat-calculator', gameData.curves ? 'Stat Calculator' : 'Force Talents'] as [string, string]] : []),
    ...(gameData?.lore?.length ? [['lore', 'Lore'] as [string, string]] : []),
    ...(history.length ? [['history', 'History'] as [string, string]] : []),
    ...(timeline.facts.length || timeline.events.some((e) => !e.isNew) ? [['events', 'Events'] as [string, string]] : []),
  ]

  const list = (xs?: string[] | null) => (xs && xs.length ? xs.join(', ') : null)
  const takeFacts = ([
    ['Rarity', hero.rarity],
    ['Class', hero.class],
    ['Damage', hero.damageType],
    ['Best in', list(hero.gameModes)],
    ['Where to get', list(hero.sourcesWhereAvailable)],
    ['Spending verdict', hero.whaleOrSkipValue],
    ['Transmute focus', list(hero.transmutePriorities)],
    ['Unique legacy piece', hero.uniqueLegacyRequired
      ? (signature.length ? <a href="#legacy">Needed for full strength</a> : 'Needed for full strength')
      : null],
  ] as [string, React.ReactNode][]).filter(([, v]) => v)

  return (
    <main>
      <JsonLd data={breadcrumbLd([DCDL_CRUMB, ['Champion Tier List', '/games/dc-dark-legion/champion-tier-list'], [hero.name, `/games/dc-dark-legion/heros/${hero.id}`]])} />
      {/* Full-art background */}
      {hero.imageFull && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: -1,
            backgroundImage: `url('${hero.imageFull}')`,
            backgroundSize: 'auto 100%',
            backgroundPosition: '115% top',
            backgroundRepeat: 'no-repeat',
            opacity: 0.2,
          }}
        />
      )}

      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', paddingTop: '2rem', paddingBottom: '4rem' }}>
        {/* Prev / Next nav — top */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <a href={`/games/dc-dark-legion/heros/${prevHero.id}`} className="btn" style={{ padding: '0.5rem 1.25rem', background: 'var(--purple)', borderColor: 'var(--purple)', fontFamily: 'Unbounded, sans-serif', textTransform: 'uppercase', fontSize: '0.72rem' }}>
            ← {prevHero.name.split('(')[0].trim()}
          </a>
          <a href="/games/dc-dark-legion/champion-tier-list" style={{ color: 'var(--gold)', fontSize: '0.85rem' }}>Back to Champion List</a>
          <a href={`/games/dc-dark-legion/heros/${nextHero.id}`} className="btn" style={{ padding: '0.5rem 1.25rem', background: 'var(--purple)', borderColor: 'var(--purple)', fontFamily: 'Unbounded, sans-serif', textTransform: 'uppercase', fontSize: '0.72rem' }}>
            {nextHero.name.split('(')[0].trim()} →
          </a>
        </div>

        {/* Hero header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <img src={classSrc} alt={hero.class} style={{ height: '3rem', objectFit: 'contain' }} />
            <h1 style={{ fontSize: '3rem', margin: 0 }}>{hero.name.split('(')[0]}</h1>
            {hero.rarity && <RarityBadge rarity={hero.rarity} />}
          </div>
          {hero.name.match(/\((.*)\)/)?.pop() && (
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--gold)' }}>
              {hero.name.match(/\((.*)\)/)?.pop()}
            </div>
          )}
          <PageTierBadges quantumTier={hero.tier} entityType="champion" entityId={id} />
          <PageEntryBadges isNew={hero.isNew} isP2W={hero.isP2W} isWatching={hero.isWatching} previousTier={hero.previousTier} currentTier={hero.tier} />
          {lastUpdated && (
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#9a9ab0' }}>
              Last updated <time dateTime={lastUpdated}>{fmtDay(lastUpdated)}</time>
            </p>
          )}
          {hero.starBreakpoint && (
            <div style={{ display: 'flex', gap: '2px', fontSize: '1.6rem', lineHeight: 1 }}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} style={{ color: i < hero.starBreakpoint! ? '#f59e0b' : '#3a3a3a' }}>★</span>
              ))}
            </div>
          )}
          {/* Factions */}
          {hero.tagSynergies.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'center', marginTop: '0.5rem' }}>
              {hero.tagSynergies.map((t) => (
                <SynergyTooltip
                  key={t.id}
                  name={t.name}
                  tagImage={t.image}
                  descImage={t.descriptionImage}
                />
              ))}
            </div>
          )}
        </div>

        {/* Ascension banner */}
        {(linkedBase || linkedAscended) && (
          <div style={{
            background: 'rgba(168,85,247,0.12)',
            border: '1px solid rgba(168,85,247,0.4)',
            borderRadius: '0.5rem',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
          }}>
            {linkedBase && (
              <div style={{ fontSize: '0.9rem' }}>
                ↑ Ascended from:{' '}
                <a href={`/games/dc-dark-legion/heros/${linkedBase.id}`} style={{ color: 'var(--gold)', fontWeight: 700 }}>
                  {linkedBase.name} ({linkedBase.rarity})
                </a>
              </div>
            )}
            {linkedAscended && (
              <div style={{ fontSize: '0.9rem' }}>
                ↑ Ascends to:{' '}
                <a href={`/games/dc-dark-legion/heros/${linkedAscended.id}`} style={{ color: 'var(--gold)', fontWeight: 700 }}>
                  {linkedAscended.name} ({linkedAscended.rarity})
                </a>
              </div>
            )}
          </div>
        )}

        <nav className="champ-jump" aria-label={`Sections on ${firstName}'s page`}>
          {jump.map(([href, label]) => <a key={href} href={`#${href}`}>{label}</a>)}
        </nav>
        <FoldHashOpener />

        {/* Quantum's Take */}
        <div className="card" id="take" style={{ scrollMarginTop: '5rem' }}>
          <h2>Quantum&apos;s Take</h2>
          {hero.tier && (
            <p style={{ marginBottom: '1rem' }}>
              Current tier: <G>{hero.tier}</G>{tierNote}, on the{' '}
              <a href="/games/dc-dark-legion/champion-tier-list" style={{ color: 'var(--gold)' }}>champion tier list</a>.
              {review?.pubDate && <> The take below is from my review of {fmtDay(review.pubDate)} and reflects the game at that time; the tier is kept current.</>}
            </p>
          )}
          {/* Facts as a panel, not template sentences: the same three sentences on all 77 pages read
              as repeated text, and an empty field used to print a red "null". Empty facts are left out. */}
          {takeFacts.length > 0 && (
            <dl className="take-facts">
              {takeFacts.map(([k, v]) => (
                <div key={k} className="take-facts__item">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {hero.quantumsTake && <ExpandableTake><TakeBody text={hero.quantumsTake} /></ExpandableTake>}
          {review && (
            <a href={`/games/dc-dark-legion/guides/${review.id}`} className="take-review-link">
              Read my full {firstName} review →
            </a>
          )}
          {(hero.starBreakpoint || (hero.acDcPriority && hero.acDcPriority.length > 0)) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {hero.starBreakpoint && (
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Star Breakpoint</span>
                  <div style={{ display: 'flex', gap: '2px', marginTop: '0.2rem' }}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <span key={i} style={{ fontSize: '1.25rem', color: i < hero.starBreakpoint! ? '#f59e0b' : '#3a3a3a', lineHeight: 1 }}>★</span>
                    ))}
                  </div>
                </div>
              )}
              {hero.acDcPriority && hero.acDcPriority.length > 0 && (
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>AC/DC Priority</span>
                  <div style={{ marginTop: '0.2rem', color: 'var(--gold)', fontWeight: 700, fontSize: '0.95rem' }}>{hero.acDcPriority.join(', ')}</div>
                </div>
              )}
            </div>
          )}
        </div>

        {shot && (
        <div className="card" id="in-game" style={{ scrollMarginTop: '5rem' }}>
          <h2>In Game</h2>
          <Shots shots={[shot]} />
        </div>
        )}

        {/* Champion Abilities */}
        <AbilityKit
          ultimate={hero.ultimate ?? null}
          globalSkill={hero.globalSkill ?? null}
          skills={hero.skills ?? []}
          upgrades={hero.upgrades ?? []}
        />

        {!gameData?.guide && (
        <div className="card">
          <h4>Recommended Legacy Pieces</h4>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              {hero.recommendedLegacyPieces?.map((p) => (
                <div key={p.id} style={{ width: '10rem' }}>
                  <LegacyPieceBox piece={p as LegacyResolved} />
                </div>
              ))}
            </div>
        </div>
        )}

        {/* Everything below the kit starts folded (Fold.tsx); the jump bar opens each one. */}
        <div className="fold-stack">
          <SignatureLegacy firstName={firstName} pieces={signature} />

          {/* The game's own Strategy Guide (with Quantum's notes) replaces the hand-picked legacy
              list; champions the guide doesn't cover keep the hand-picked list. */}
          {gameData?.guide && (
            <StrategyGuide
              guide={gameData.guide}
              notes={hero.guideNotes}
              legacy={allLegacy}
              heros={allHeros}
            />
          )}

          {gameData && (
            <ChampionGameData
              curves={gameData.curves} firstLevel={gameData.firstLevel} maxLevel={gameData.maxLevel}
              talents={gameData.talents} lore={gameData.lore} stars={gameData.stars ?? null}
              skillUnlocks={gameData.skillUnlocks ?? {}}
              baseSkins={CALC_SKINS}
              championId={hero.id}
              skillNames={{
                Ultimate: hero.ultimate?.name ?? '',
                ...Object.fromEntries((hero.skills ?? []).map((s, i) => [`Skill ${i + 1}`, s.name])),
              }}
            />
          )}

          <EntityHistory name={firstName} entries={history} />

          <ChampionEventStrip id={hero.id} name={firstName} />
        </div>

        <VotingWidget entityType="champion" entityId={id} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <a href={`/games/dc-dark-legion/heros/${prevHero.id}`} className="btn" style={{ padding: '0.5rem 1.25rem', background: 'var(--purple)', borderColor: 'var(--purple)', fontFamily: 'Unbounded, sans-serif', textTransform: 'uppercase', fontSize: '0.72rem' }}>
            ← {prevHero.name.split('(')[0].trim()}
          </a>
          <a href="/games/dc-dark-legion/champion-tier-list" style={{ color: 'var(--gold)', fontSize: '0.85rem' }}>Back to Champion List</a>
          <a href={`/games/dc-dark-legion/heros/${nextHero.id}`} className="btn" style={{ padding: '0.5rem 1.25rem', background: 'var(--purple)', borderColor: 'var(--purple)', fontFamily: 'Unbounded, sans-serif', textTransform: 'uppercase', fontSize: '0.72rem' }}>
            {nextHero.name.split('(')[0].trim()} →
          </a>
        </div>
      </div>
    </main>
  )
}
