import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getResolvedHeros, getResolvedLegacy } from '@/src/dcdl/lib/data'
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

  // The share image comes from ./opengraph-image.tsx.
  return {
    title: `${hero.name} — DC: Dark Legion Tier & Guide | Quantum Game Guides`,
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
const Null = () => <span style={{ color: '#ef4444', fontWeight: 700 }}>null</span>

export default async function HeroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Same tier source as the tier list (Supabase first, heros.json fallback), so the badge,
  // the take card and the list never disagree between a tier save and the next commit.
  const allHeros = (await getOfficialHeros()).slice().sort((a, b) => a.name.localeCompare(b.name))
  const hero = allHeros.find((h) => h.id === id)
  if (!hero) return notFound()

  const idx = allHeros.indexOf(hero)
  const prevHero = allHeros[(idx - 1 + allHeros.length) % allHeros.length]
  const nextHero = allHeros[(idx + 1) % allHeros.length]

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

        {/* Quantum's Take */}
        <div className="card">
          <h2>Quantum&apos;s Take</h2>
          {hero.tier && (
            <p style={{ marginBottom: '1rem' }}>
              Current tier: <G>{hero.tier}</G>{tierNote}, on the{' '}
              <a href="/games/dc-dark-legion/champion-tier-list" style={{ color: 'var(--gold)' }}>champion tier list</a>.
              {review?.pubDate && <> The take below is from my review of {fmtDay(review.pubDate)} and reflects the game at that time; the tier is kept current.</>}
            </p>
          )}
          <p style={{ marginBottom: '1rem' }}>
            <G>{firstName}</G> is a{' '}
            {hero.rarity ? <G>{hero.rarity} </G> : <><Null />{' '}</>}
            <G>{hero.class}</G> Champion who does{' '}
            {hero.damageType ? <G>{hero.damageType}</G> : <Null />} damage.{' '}
            <G>{firstName}</G> is best used in{' '}
            {hero.gameModes && hero.gameModes.length > 0 ? <G>{hero.gameModes.join(', ')}</G> : <Null />}.
          </p>
          <p style={{ marginBottom: '1rem' }}>
            They can be obtained in{' '}
            {hero.sourcesWhereAvailable && hero.sourcesWhereAvailable.length > 0
              ? <G>{hero.sourcesWhereAvailable.join(', ')}</G>
              : <Null />}.{' '}
            {hero.whaleOrSkipValue && (
              <>Based on our analysis, <G>{firstName}</G> is <G>{hero.whaleOrSkipValue}</G>. Plan your spending decisions for Anvils and Selector Shards accordingly.</>
            )}
          </p>
          <p style={{ marginBottom: hero.quantumsTake ? '1rem' : 0 }}>
            You should focus on the following transmutes for <G>{firstName}</G>:{' '}
            {hero.transmutePriorities && hero.transmutePriorities.length > 0
              ? <G>{hero.transmutePriorities.join(', ')}</G>
              : <Null />}.
          </p>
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

        {/* The game's own Strategy Guide (with Quantum's notes) replaces the hand-picked legacy
            list; champions the guide doesn't cover keep the hand-picked list. */}
        {gameData?.guide ? (
          <StrategyGuide
            guide={gameData.guide}
            notes={hero.guideNotes}
            legacy={allLegacy}
            heros={allHeros}
          >
            {hero.uniqueLegacyRequired && (
              <p style={{ margin: hero.guideNotes ? '0 0 1rem' : 0, lineHeight: 1.65 }}>
                <G>{firstName}</G> requires their unique legacy piece to operate at full capacity. Until you equip it, this champion may not work as well as intended. Treat the other pieces here as placeholders until you can afford the magic eye investment, if this is a champion you plan to invest heavily into.
              </p>
            )}
          </StrategyGuide>
        ) : (
        <div className="card">
          <h4>Recommended Legacy Pieces</h4>
          {hero.uniqueLegacyRequired && (
            <p style={{ marginTop: '0.75rem', marginBottom: 0, lineHeight: 1.65 }}>
              <G>{firstName}</G> requires their unique legacy piece to operate at full capacity. Until you equip it, this champion may not work as well as intended. The other legacy pieces recommended in this section are simply meant to be placeholders to use until you can afford the magic eye investment if this is a champion you plan to invest heavily into.
            </p>
          )}
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              {hero.recommendedLegacyPieces?.map((p) => (
                <div key={p.id} style={{ width: '10rem' }}>
                  <LegacyPieceBox piece={p as LegacyResolved} />
                </div>
              ))}
            </div>
        </div>
        )}

        {/* Champion Abilities */}
        <AbilityKit
          ultimate={hero.ultimate ?? null}
          globalSkill={hero.globalSkill ?? null}
          skills={hero.skills ?? []}
          upgrades={hero.upgrades ?? []}
        />

        <SignatureLegacy firstName={firstName} pieces={signature} />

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
