import Link from 'next/link'
import './page.css'
import { PUBLIC_SECTIONS, SHOW_INFOGRAPHICS } from '@/src/lib/siteConfig'
import { pageMeta, organizationLd, websiteLd, faqLd } from '@/src/lib/seo'
import JsonLd from './components/JsonLd'
import { getGuidesList, getGameInfo, getPatchNotes, type GuideMeta } from '@/src/dcdl/lib/content-db'
import { getOfficialHeros, getOfficialTiersUpdatedAt } from '@/src/dcdl/lib/tier-db'
import { getLegacy } from '@/src/dcdl/lib/data'
import { getChampionFirsts, formatDate } from '@/src/dcdl/lib/event-history'
import { TIER_COLORS } from '@/src/dcdl/components/TierBadge'
import { guideGame, guidePath, type GuideGame } from '@/src/lib/guide-games'
import { invTierCatalog } from '@/src/inv/lib/quantum-tiers'
import { coverFocus } from '@/src/lib/cover-focus'
import { TIERS as INV_TIERS, TIER_COLORS as INV_TIER_COLORS } from '@/src/inv/lib/constants'
import { isUnitIndexable } from '@/src/qgg/notes'

// Data here changes when a guide, tier list or code is saved; those saves call
// revalidateSite(), so a daily refresh is only the fallback (Vercel request budget).
export const revalidate = 86400

const HAS_OTHER_GAMES = PUBLIC_SECTIONS.godforge || PUBLIC_SECTIONS.invokers || PUBLIC_SECTIONS.voidHunters

export const metadata = pageMeta({
  title: 'Quantum Game Guides: DC: Dark Legion Tier Lists, Guides & Tools',
  description: HAS_OTHER_GAMES
    ? 'DC: Dark Legion champion and legacy tier lists with a written take on every pick, event guides with real costs and odds, best teams, Combat Cycle bosses and a Battle for Gotham planner. Plus Void Hunters, Invokers: Titan Legacy and Godforge.'
    : 'DC: Dark Legion champion and legacy tier lists with a written take on every pick, event guides with real costs and odds, best teams, Combat Cycle bosses and a Battle for Gotham planner.',
  path: '/',
})

const D = '/games/dc-dark-legion'
const YT = 'https://www.youtube.com/@Quantumx86'
const DISCORD = 'https://discord.gg/BSPQuvGdSP'
const X = 'https://x.com/Quantumx86'

const GAME_ART: Record<GuideGame, string> = {
  dcdl: '/images/games/dcdlmain.png',
  godforge: '/images/games/godforgemain.png',
  invokers: '/images/games/invokersmain.webp',
  voidhunters: '/images/games/voidhuntersmain.jpg',
}

const GAME_SECTION: Record<GuideGame, keyof typeof PUBLIC_SECTIONS> = {
  dcdl: 'dcdl',
  godforge: 'godforge',
  invokers: 'invokers',
  voidhunters: 'voidHunters',
}

const GAMES: { id: GuideGame; name: string; blurb: string; accent: string; links: { label: string; href: string }[] }[] = [
  {
    id: 'dcdl',
    name: 'DC: Dark Legion',
    blurb: 'My main game: champion and legacy tier lists with a take on every pick, best teams, event guides, Combat Cycle and planners.',
    accent: '#4f8ef7',
    links: [
      { label: 'Champion Tier List', href: `${D}/champion-tier-list` },
      { label: 'Legacy Tier List', href: `${D}/legacy-tier-list` },
      { label: 'Guides', href: `${D}/guides` },
    ],
  },
  {
    id: 'invokers',
    name: 'Invokers: Titan Legacy',
    blurb: 'Every Invoker and Titan with full kits at all eleven levels, an overall tier list, and the rankings for each boss.',
    accent: '#4ee5e0',
    links: [
      { label: 'Invoker Tier List', href: '/games/invokers/invoker-tier-list' },
      { label: 'Titan Tier List', href: '/games/invokers/titan-tier-list' },
      { label: 'News', href: '/games/invokers/guides' },
    ],
  },
  {
    id: 'voidhunters',
    name: 'Void Hunters',
    blurb: 'Hunting Grounds playtest coverage: a hunter tier list, every kit with its real numbers, and a redline of what changed in each one.',
    accent: '#e0663a',
    links: [
      { label: 'Hunter Tier List', href: '/games/void-hunters/hunter-tier-list' },
      { label: 'Status Effects', href: '/games/void-hunters/status-effects' },
      { label: 'News', href: '/games/void-hunters/guides' },
    ],
  },
  {
    id: 'godforge',
    name: 'Godforge',
    blurb: 'A pre-launch hero database: kits, stats by rank and the heroes worth watching before the game opens.',
    accent: '#c9a25a',
    links: [
      { label: 'Hero Tier List', href: '/games/godforge/hero-tier-list' },
      { label: 'Dungeons', href: '/games/godforge/dungeons' },
      { label: 'News', href: '/games/godforge' },
    ],
  },
]

// What the site offers for DC: Dark Legion, grouped the way players look for it.
const PILLARS: { title: string; text: string; icon: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Beginner guides',
    text: 'How champions are earned and powered up, what a free-to-play account can expect from each month, and where your resources do the most good.',
    icon: 'M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h12M8 7h6',
    links: [
      { label: 'Getting champions', href: `${D}/guides/intro-2-champs` },
      { label: 'Monthly Anvil floors', href: `${D}/guides/monthly-anvil-floors` },
      { label: 'All guides', href: `${D}/guides` },
    ],
  },
  {
    title: 'Champion reviews',
    text: 'Every champion page has my written take: what they do, where they fit and whether they deserve your shards, next to their full kit.',
    icon: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9Z',
    links: [
      { label: 'Browse champions', href: `${D}/champion-tier-list?view=grid` },
      { label: 'Best teams', href: `${D}/best-teams` },
    ],
  },
  {
    title: 'Tier lists',
    text: 'My champion and legacy piece rankings, updated after every balance change, with the reason a pick moved. Members can vote on their own ranking too.',
    icon: 'M4 6h16M4 12h10M4 18h6',
    links: [
      { label: 'Champions', href: `${D}/champion-tier-list` },
      { label: 'Legacy pieces', href: `${D}/legacy-tier-list` },
      { label: 'Community votes', href: `${D}/legacy/community-tier` },
    ],
  },
  {
    title: 'News and updates',
    text: 'Write-ups on what each update changes, a dated list of every update since 2024, and a record of which champions ran in which event.',
    icon: 'M5 4h11l3 3v13H5ZM8 9h8M8 13h8M8 17h5',
    links: [
      { label: 'Updates', href: `${D}/patch-notes` },
      { label: 'Event history', href: `${D}/event-history` },
    ],
  },
  {
    title: 'Stats and data',
    text: 'Champion stats from level 1 to 700, Force talent costs, legacy Gear Effects at every star, base skin bonuses and the full Supreme Commander point tables.',
    icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    links: [
      { label: 'Base skins', href: `${D}/base-skins` },
      { label: 'Supreme Commander', href: `${D}/supreme-commander` },
      { label: 'Combat Cycle', href: `${D}/combat-cycle` },
    ],
  },
  {
    title: 'Tools and calculators',
    text: 'Plan your league’s Battle for Gotham layout, work out a champion’s real stats with your own gear and research, and export any tier list as an image.',
    icon: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4Z',
    links: [
      { label: 'Gotham planner', href: `${D}/ship-combat-guides` },
      ...(SHOW_INFOGRAPHICS ? [{ label: 'Infographics', href: `${D}/infographics` }] : []),
    ],
  },
]

const FAQ = [
  {
    q: 'Who writes Quantum Game Guides?',
    a: 'Quantum, a gacha and strategy game content creator who also covers these games on YouTube, along with select vetted community contributors such as Tyvokka and SEKJU. The tier lists, champion takes and guides are based on firsthand play and official patch notes.',
  },
  {
    q: 'How often is the DC: Dark Legion tier list updated?',
    a: 'After every balance change, new champion and Bleed that moves the meta. The date of the last change is shown at the top of each tier list.',
  },
  {
    q: 'Does the site post leaks?',
    a: 'No. Everything here is already live in the game or has been announced by the developers. Upcoming content is covered once it is official.',
  },
  {
    q: 'Is this site affiliated with the game developers?',
    a: 'No. Quantum Game Guides is an independent fan site. Game names, characters and art belong to their owners.',
  },
]

async function getLatestVideo(): Promise<{ id: string; title: string } | null> {
  if (!process.env.YOUTUBE_API_KEY) return null
  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=UCu4ftCdHwu6imYFbjIUAbhg&maxResults=10&order=date&type=video&key=${process.env.YOUTUBE_API_KEY}`,
      { next: { revalidate: 86400 } },
    )
    const items = ((await res.json()).items ?? []) as { id?: { videoId?: string }; snippet?: { title?: string } }[]
    const item = HAS_OTHER_GAMES
      ? items[0]
      : items.find((it) => /dark legion|dcdl/i.test(it.snippet?.title ?? '')) ?? items[0]
    return item?.id?.videoId ? { id: item.id.videoId, title: item.snippet?.title ?? 'Latest video' } : null
  } catch {
    return null
  }
}

const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : ''

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

function GuideCard({ g, big = false, focus }: { g: GuideMeta; big?: boolean; focus?: string }) {
  const game = guideGame(g.game)
  return (
    <a href={guidePath(g.game, g.id)} className={big ? 'hp-post hp-post--big' : 'hp-post'}>
      <div className="hp-post-img">
        <img src={g.coverImage || GAME_ART[g.game]} alt="" loading={big ? 'eager' : 'lazy'} decoding="async" style={focus ? { objectPosition: focus } : undefined} />
      </div>
      <div className="hp-post-body">
        <div className="hp-post-meta">
          <span className={`hp-chip hp-chip--${g.game}`}>{game.label}</span>
          {g.pubDate && <time dateTime={g.pubDate}>{shortDate(g.pubDate)}</time>}
        </div>
        <h3 className="hp-post-title">{g.title}</h3>
        {big && g.description && <p className="hp-post-desc">{g.description}</p>}
        <span className="hp-post-by">By {g.author || 'Quantum'}</span>
      </div>
    </a>
  )
}

export default async function Home() {
  const [guides, gameInfo, patchNotes, heros, tiersSavedAt, video] = await Promise.all([
    getGuidesList('all').catch(() => [] as GuideMeta[]),
    getGameInfo('dcdl').catch(() => ({ latestServer: '', patchNotes: '', gameCodes: [] as string[] })),
    getPatchNotes('dcdl').catch(() => []),
    getOfficialHeros(),
    getOfficialTiersUpdatedAt().catch(() => null),
    getLatestVideo(),
  ])

  // Top of the Invoker tier list (Quantum's ranking once saved, else the boss-list average).
  const invCatalog = PUBLIC_SECTIONS.invokers ? await invTierCatalog('inv_invoker').then((r) => r.items).catch(() => []) : []
  const tierRank = (t: string) => { const i = (INV_TIERS as readonly string[]).indexOf(t); return i === -1 ? 99 : i }
  const topInvokers = invCatalog
    .map((u, i) => ({ ...u, i }))
    .filter((u) => u.tier)
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier) || a.i - b.i)
    .slice(0, 6)

  const visibleGuides = guides.filter((g) => PUBLIC_SECTIONS[GAME_SECTION[g.game]])
  // DC: Dark Legion is the main game, so its newest post leads; the rest is every game, newest first.
  const featured = visibleGuides.find((g) => g.game === 'dcdl') ?? visibleGuides[0]
  const rest = visibleGuides.filter((g) => g !== featured).slice(0, 6)
  // Crop each cover on the character's face (see src/lib/cover-focus.ts).
  const focus = new Map(await Promise.all([featured, ...rest].filter(Boolean).map(async (g) => [g!.id, await coverFocus(g!.coverImage)] as const)))
  const latestPatch = patchNotes[0]
  const codes = gameInfo.gameCodes.filter(Boolean).slice(0, 3)

  const heroById = new Map(heros.map((h) => [h.id, h]))
  // Release order comes from the event history (dated official posts). Champions
  // flagged New in the admin lead the row, since the history can lag a release.
  const firsts = getChampionFirsts().filter((f) => heroById.has(f.champion.id))
  const flaggedNew = heros
    .filter((h) => h.isNew && !firsts.slice(0, 6).some((f) => f.champion.id === h.id))
    .map((h) => ({ hero: h, name: h.name.replace(/\s*\((Mythic\+?|Legendary|Epic)\)/, ''), how: 'New', date: '' }))
  const newChampions = [
    ...flaggedNew,
    ...firsts.filter((f) => !flaggedNew.some((n) => n.hero.id === f.champion.id))
      .map((f) => ({ hero: heroById.get(f.champion.id)!, name: f.champion.name, how: f.how, date: formatDate(f.fact.date) })),
  ].slice(0, 6)
  const newest = newChampions[0]

  const takes = heros.filter((h) => h.quantumsTake?.trim()).length
  const stats = [
    { n: heros.length, label: 'champions ranked' },
    { n: takes, label: 'champion write-ups' },
    { n: getLegacy().length, label: 'legacy pieces' },
    { n: visibleGuides.length, label: 'guides and news posts' },
  ]

  return (
    <main className="hp">
      <JsonLd data={[organizationLd, websiteLd, faqLd(FAQ)]} />

      {/* ── HERO ───────────────────────────────────────────── */}
      <section className="hp-hero">
        <div className="container hp-hero-grid">
          <div className="hp-hero-text">
            <p className="hp-overline">
              <img src="/images/site/Q GOLD ICON.png" alt="" className="hp-overline-icon" />
              Quantum Game Guides
            </p>
            <h1 className="hp-title">
              {HAS_OTHER_GAMES ? 'DC: Dark Legion and Invokers tier lists, ' : 'DC: Dark Legion tier lists, '}
              <span className="hp-title-accent">guides and tools</span>
            </h1>
            <p className="hp-lede">
              I&apos;m Quantum. I play the games I cover, make videos about them, and write up what I learn here: tier lists with the reason behind every pick, event guides with the real costs and odds, and tools that do the math for you.
              {HAS_OTHER_GAMES && ' I also cover Void Hunters and Godforge.'} Everything on the site is already live in the game.
            </p>
            <div className="hp-cta-row">
              <a href={`${D}/champion-tier-list`} className="hp-btn hp-btn--gold">Champion Tier List</a>
              <a href={`${D}/guides`} className="hp-btn">Latest Guides</a>
            </div>
            <ul className="hp-stats">
              {stats.map((s) => (
                <li key={s.label}>
                  <strong>{s.n}</strong>
                  <span>{s.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="hp-now" aria-label="DC: Dark Legion right now">
            <p className="hp-now-head">DC: Dark Legion right now</p>
            {codes.length > 0 && (
              <div className="hp-now-row">
                <span className="hp-now-label">{codes.length > 1 ? 'Active codes' : 'Active code'}</span>
                <span className="hp-now-codes">
                  {codes.map((c) => <code key={c} className="hp-now-code">{c}</code>)}
                </span>
              </div>
            )}
            {gameInfo.latestServer && (
              <div className="hp-now-row">
                <span className="hp-now-label">Newest server</span>
                <span className="hp-now-val">{gameInfo.latestServer}</span>
              </div>
            )}
            {newest && (
              <a href={`${D}/heros/${newest.hero.id}`} className="hp-now-row hp-now-link">
                <span className="hp-now-label">Newest champion</span>
                <span className="hp-now-val">{newest.name}</span>
              </a>
            )}
            {latestPatch && (
              <a href={`${D}/patch-notes`} className="hp-now-row hp-now-link">
                <span className="hp-now-label">Latest update</span>
                <span className="hp-now-val">{latestPatch.title || 'Patch notes'}</span>
              </a>
            )}
            {tiersSavedAt && (
              <a href={`${D}/champion-tier-list`} className="hp-now-row hp-now-link">
                <span className="hp-now-label">Tier list updated</span>
                <span className="hp-now-val">{shortDate(tiersSavedAt)}</span>
              </a>
            )}
          </aside>
        </div>
      </section>

      {/* ── GAMES ──────────────────────────────────────────── */}
      {HAS_OTHER_GAMES && (
        <section className="hp-section">
          <div className="container">
            <div className="hp-section-head">
              <h2>Pick your game</h2>
            </div>
            <div className="hp-games">
              {GAMES.filter((g) => PUBLIC_SECTIONS[GAME_SECTION[g.id]]).map((g) => (
                <div key={g.id} className="hp-game" style={{ '--accent': g.accent } as React.CSSProperties}>
                  <a href={guideGame(g.id).hub} className="hp-game-art" aria-label={g.name}>
                    <img src={GAME_ART[g.id]} alt="" loading="lazy" decoding="async" />
                  </a>
                  <div className="hp-game-body">
                    <h3><a href={guideGame(g.id).hub}>{g.name}</a></h3>
                    <p>{g.blurb}</p>
                    <div className="hp-game-links">
                      {g.links.map((l) => (
                        <a key={l.href} href={l.href}>{l.label}</a>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── NEW CHAMPIONS ──────────────────────────────────── */}
      {newChampions.length > 0 && (
        <section className="hp-section">
          <div className="container">
            <div className="hp-section-head">
              <h2>Latest champions</h2>
              <a href={`${D}/event-history`} className="hp-more">Release history →</a>
            </div>
            <div className="hp-champs">
              {newChampions.map(({ hero, name, how, date }) => (
                <a key={hero.id} href={`${D}/heros/${hero.id}`} className="hp-champ">
                  <div className="hp-champ-img">
                    <img src={hero.imageHeadshot || '/dcdl/heros/headshot_images/_placeholder.webp'} alt="" loading="lazy" decoding="async" />
                    {hero.tier && (
                      <span className="hp-tier" style={{ background: TIER_COLORS[hero.tier] ?? '#666' }}>{hero.tier}</span>
                    )}
                  </div>
                  <span className="hp-champ-name">{name}</span>
                  <span className="hp-champ-sub">{date ? `${how} · ${date}` : how}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── GUIDES + NEWS ──────────────────────────────────── */}
      {featured && (
        <section className="hp-section">
          <div className="container">
            <div className="hp-section-head">
              <h2>Latest guides and news</h2>
              <a href={`${D}/guides`} className="hp-more">All DC: Dark Legion guides →</a>
            </div>
            <div className="hp-feed">
              <GuideCard g={featured} big focus={focus.get(featured.id)} />
              <div className="hp-feed-list">
                {rest.map((g) => (
                  <GuideCard key={`${g.game}/${g.id}`} g={g} focus={focus.get(g.id)} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── INVOKERS SPOTLIGHT ──────────────────────────────── */}
      {PUBLIC_SECTIONS.invokers && topInvokers.length > 0 && (
        <section className="hp-section">
          <div className="container">
            <div className="hp-section-head">
              <h2>Invokers: Titan Legacy</h2>
              <Link href="/games/invokers/invoker-tier-list" className="hp-more" prefetch={false}>Invoker tier list →</Link>
            </div>
            <p className="hp-section-lede">
              The highest-rated Invokers right now. Every Invoker and Titan has a page with their full kit at all eleven levels, and there is a separate ranking for each boss, so you can build for the fight in front of you.
            </p>
            <div className="hp-champs hp-champs--inv">
              {topInvokers.map((u) => (
                <a
                  key={u.id}
                  href={isUnitIndexable('invokers', u.id) ? `/games/invokers/heroes/${u.id}` : `/games/invokers/invoker-tier-list?preview=${encodeURIComponent(u.id)}`}
                  className="hp-champ"
                >
                  <div className="hp-champ-img hp-champ-img--inv">
                    {u.img && <img src={u.img} alt="" loading="lazy" decoding="async" />}
                    <span className="hp-tier" style={{ background: INV_TIER_COLORS[u.tier] ?? '#666' }}>{u.tier}</span>
                  </div>
                  <span className="hp-champ-name">{u.name}</span>
                  <span className="hp-champ-sub">{u.group}</span>
                </a>
              ))}
            </div>
            <div className="hp-pillar-links hp-inv-links">
              <Link href="/games/invokers/titan-tier-list" prefetch={false}>Titan tier list</Link>
              <Link href="/games/invokers/status-effects" prefetch={false}>Status effects</Link>
              <Link href="/games/invokers/guides" prefetch={false}>Invokers news and guides</Link>
            </div>
          </div>
        </section>
      )}

      {/* ── WHAT'S HERE ────────────────────────────────────── */}
      <section className="hp-section hp-section--tint">
        <div className="container">
          <div className="hp-section-head hp-section-head--center">
            <h2>Everything for DC: Dark Legion in one place</h2>
            <p>The site started as a home for my DC: Dark Legion tier list. It now covers the whole game, from your first summon to Supreme Commander.</p>
          </div>
          <div className="hp-pillars">
            {PILLARS.map((p) => (
              <div key={p.title} className="hp-pillar">
                <span className="hp-pillar-icon"><Icon d={p.icon} /></span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <div className="hp-pillar-links">
                  {p.links.map((l) => (
                    <a key={l.href} href={l.href}>{l.label}</a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW THE TIER LISTS WORK + ABOUT ────────────────── */}
      <section className="hp-section hp-section--tint">
        <div className="container hp-about">
          <div className="hp-about-text">
            <h2>How the tier lists work</h2>
            <p>
              The champion tier list is my own ranking, not a vote. When a balance change, a new champion or a new legacy piece shifts the meta, the list is updated and any champion who moved shows an arrow for the tier they came from. Every champion page explains the placement in my written take, next to the full kit and stats.
            </p>
            <p>
              Signed-in members can cast their own vote on every champion and legacy piece, and the community result is shown next to mine, so you can see where players disagree. Champions without a current ranking sit in Historical Reference instead of being dropped.
            </p>
            <h2>Who&apos;s behind the site</h2>
            <p>
              I&apos;m a content creator focused on hero collector RPGs, and DC: Dark Legion is my main game. I started this site because good information about it was scattered across Discord servers and old videos. The goal is to keep it organized, honest and current, and to show the working behind every recommendation.
            </p>
            <a href="/about" className="hp-more">More about Quantum →</a>
          </div>
          <div className="hp-video">
            <a href={video ? `https://www.youtube.com/watch?v=${video.id}` : YT} target="_blank" rel="noopener noreferrer" className="hp-video-card">
              {video ? (
                <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
              ) : (
                <img src="/images/site/Quantum Purple Background.png" alt="" loading="lazy" decoding="async" />
              )}
              <span className="hp-video-play" aria-hidden="true">▶</span>
              <span className="hp-video-title">{video ? video.title : 'Watch on YouTube'}</span>
            </a>
            <p className="hp-video-note">More videos on the <a href={YT} target="_blank" rel="noopener noreferrer">Quantum YouTube channel</a>.</p>
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────── */}
      <section className="hp-section">
        <div className="container hp-faq">
          <h2>Questions</h2>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── COMMUNITY ──────────────────────────────────────── */}
      <section className="hp-section hp-section--last">
        <div className="container">
          <div className="hp-community">
            <div className="hp-community-text">
              <h2>Join the community</h2>
              <p>Ask questions, share your pulls and argue about the tier list with other players.</p>
            </div>
            <div className="hp-community-cards">
              <a href={DISCORD} target="_blank" rel="noopener noreferrer" className="hp-social">
                <img src="/images/site/Discord-Logo-Blurple.png" alt="" />
                <span><strong>Discord</strong>Chat with players and get help with your account</span>
              </a>
              <a href={YT} target="_blank" rel="noopener noreferrer" className="hp-social">
                <img src="/images/site/yt_logo_mono_dark.png" alt="" />
                <span><strong>YouTube</strong>Guides, reviews and live streams</span>
              </a>
              <a href={X} target="_blank" rel="noopener noreferrer" className="hp-social">
                <img src="/images/site/twitter_logo_white.png" alt="" />
                <span><strong>X</strong>Tier list changes and update news</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
