import Link from 'next/link'
import './about.css'
import { pageMeta } from '@/src/lib/seo'
import { CONTACT_EMAIL, BUSINESS_EMAIL, DISCORD_HANDLE } from '@/src/lib/contact'
import { PUBLIC_SECTIONS } from '@/src/lib/siteConfig'

export const metadata = pageMeta({
  title: 'About Quantum',
  description:
    'Quantum is the content creator behind Quantum Game Guides and the Quantum | Game Guides YouTube channel: how the tier lists and Whale or Skip reviews are made, corrections, independence and how to get in touch.',
  path: '/about',
})

export const revalidate = 3600

async function getLatestQuantumVideo() {
  try {
    const hasOther = PUBLIC_SECTIONS.godforge || PUBLIC_SECTIONS.invokers || PUBLIC_SECTIONS.voidHunters
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=UCu4ftCdHwu6imYFbjIUAbhg&maxResults=10&order=date&type=video&key=${process.env.YOUTUBE_API_KEY}`
    )
    const data = await res.json()
    const items = data.items ?? []
    const item = hasOther
      ? items[0]
      : items.find((it) => /dark legion|dcdl/i.test(it.snippet?.title ?? '')) ?? items[0]
    return item?.id?.videoId ?? null
  } catch {
    return null
  }
}

export default async function About() {
  const latestVideoId = await getLatestQuantumVideo()
  return (
    <main>
      <section className="about-hero">
        <div className="container">
          <h1 className="about-heading">
            <img src="/images/site/Q GOLD LOGOTYPE.png" alt="Quantum" className="about-logotype" />
          </h1>
        </div>
      </section>

      <section className="about-content">
        <div className="container">
          <div className="about-grid">
            <div className="bio-section">
              <h2>Who Quantum Is</h2>
              <p>
                Quantum is a gaming content creator focused on mobile hero collector RPGs, and the person behind both this site and the{' '}
                <a href="https://www.youtube.com/@Quantumx86" target="_blank" rel="noopener noreferrer">Quantum | Game Guides</a> YouTube
                channel. The channel started in August 2023 and, as of December 2026, has more than 6,500 subscribers, over 600 videos and
                upwards of 1.6 million views, watched mostly in the United States, the UK, Canada and Germany.
              </p>
              <p>
                DC: Dark Legion is his main game, and he has played it since its first test: the landscape beta in 2024, the portrait
                beta in September 2024, soft launch in November 2024 and the global launch in March 2025. He plays on Server 200, the
                game&apos;s oldest server. He has made Whale or Skip reviews of more than 40 champions since February 2025, covers
                each update and event as it lands, and tests teams on his own account.
                {(PUBLIC_SECTIONS.godforge || PUBLIC_SECTIONS.invokers || PUBLIC_SECTIONS.voidHunters) && ' He also covers Godforge, Invokers: Titan Legacy and Void Hunters, including their public tests.'} When he&apos;s not grinding out guides or making videos, you
                can find him enjoying an ice cold Mountain Dew Baja Blast Zero and playing World of Warcraft: Forever.
              </p>
              <p>
                This site exists because good game information is scattered, outdated, or locked behind Discord walls. The goal is to
                keep it organized, honest and current, and to show the working behind every recommendation.
              </p>

              <h3>Connect</h3>
              <ul className="connect-links">
                <li>
                  <a href="https://www.youtube.com/@Quantumx86" target="_blank" rel="noopener noreferrer">
                    <img src="/images/site/yt_logo_mono_dark.png" alt="YouTube Channel" className="social-icon" />
                  </a>
                </li>
                <li>
                  <a href="https://discord.gg/BSPQuvGdSP" target="_blank" rel="noopener noreferrer">
                    <img src="/images/site/Discord-Logo-Blurple.png" alt="Join Discord Community" className="social-icon" />
                  </a>
                </li>
                <li>
                  <a href="https://x.com/Quantumx86" target="_blank" rel="noopener noreferrer">
                    <img src="/images/site/twitter_logo_white.png" alt="Follow on X" className="social-icon" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="video-section">
              <h2>Latest Video</h2>
              {latestVideoId ? (
                <div className="video-container">
                  <iframe
                    width="100%"
                    height="315"
                    src={`https://www.youtube.com/embed/${latestVideoId}`}
                    title="Latest Quantum video"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                </div>
              ) : (
                <div className="placeholder">
                  <a href="https://www.youtube.com/@Quantumx86" target="_blank" rel="noopener noreferrer">
                    View latest videos on YouTube →
                  </a>
                </div>
              )}
              <p className="video-note">
                <a href="https://www.youtube.com/@Quantumx86" target="_blank" rel="noopener noreferrer">
                  View all videos on YouTube →
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-site">
        <div className="container">
          <h2 className="site-section-heading">How the Site Works</h2>
          <div className="about-method">
            <h3>Tier lists</h3>
            <p>
              The DC: Dark Legion champion tier list is Quantum&apos;s own ranking, not a vote, and the legacy piece list is ranked
              jointly with Tyvokka. Champions are judged on what they do for a team in the modes that matter most (PvP, Combat Cycle
              bosses and the main PvE content) and on what they cost to build. The lists change when a new champion, legacy piece or
              balance update shifts the meta, and a champion who moved shows the tier it came from. Members can cast their own votes,
              and the community result is always shown separately from Quantum&apos;s ranking.
            </p>
            <h3>Whale or Skip reviews</h3>
            <p>
              Each new champion gets a review that ends in a verdict: whale (worth spending on), skip, or somewhere in between. The
              verdict weighs the kit, the legacy piece, which teams the champion fits, and how much it costs to make them work, for
              both spenders and free-to-play players. If a later update changes the verdict, the review says so with a dated note
              rather than being quietly rewritten.
            </p>
            <h3>Where the information comes from</h3>
            <p>
              Quantum&apos;s own gameplay, official patch notes and announcements, and public tests. Only content that is already
              released or publicly announced goes on the site.
            </p>
            <h3>Corrections</h3>
            <p>
              If something is wrong, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or message {DISCORD_HANDLE} on
              Discord. Errors are fixed on the page itself, and a guide that changes after publishing shows an &ldquo;Updated&rdquo; date
              under its title.
            </p>
            <h3>Independence</h3>
            <p>
              No developer or publisher pays for coverage, and no one can buy a tier placement. Ads on the site are run by Google
              AdSense and do not influence rankings. Any sponsored content, in videos or on the site, is labelled as sponsored.
              Business inquiries go to <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>.
            </p>
            <h3>Contributors</h3>
            <p>
              Alongside Quantum&apos;s own writing, select guides and rankings are produced with vetted community contributors:
              <strong> Tyvokka</strong> co-ranks the DC: Dark Legion legacy piece tier list and collaborates on team setups, and
              <strong> SEKJU</strong> contributes in-depth resource and F2P math guides (such as the monthly Anvil floor
              breakdowns). Every contributor piece is reviewed by Quantum before publication.
            </p>
            <p>
              More ways to get in touch are on the <Link href="/contact" prefetch={false}>Contact</Link> page.
            </p>
          </div>
        </div>
      </section>

      <section className="about-site">
        <div className="container">
          <h2 className="site-section-heading">What You&apos;ll Find Here</h2>
          <p className="site-section-intro">
            {(PUBLIC_SECTIONS.godforge || PUBLIC_SECTIONS.invokers || PUBLIC_SECTIONS.voidHunters)
              ? 'Quantum Game Guides covers DC: Dark Legion in depth, with lighter coverage of three newer games: character databases, tier lists, community voting, status effect references, interactive planning tools, and written guides. Only content that is already live in each game goes on the site.'
              : 'Quantum Game Guides covers DC: Dark Legion in depth: champion and legacy tier lists, community voting, event guides, Combat Cycle breakdowns, interactive planning tools, and written reviews. Only content that is already live in the game goes on the site.'}
          </p>
          <div className="games-overview">
            <div className="game-overview-card">
              <h3>DC: Dark Legion</h3>
              <p>
                Quantum&apos;s champion and legacy tier lists with a written take on every champion, best teams, Combat Cycle boss guides, Supreme Commander tables, event and Bleed history, a stat calculator on every champion page, and the Battle for Gotham planner.
              </p>
              <Link href="/games/dc-dark-legion/guides" className="overview-link" prefetch={false}>Explore DCDL →</Link>
            </div>
            {PUBLIC_SECTIONS.voidHunters && (
              <div className="game-overview-card">
                <h3>Void Hunters</h3>
                <p>
                  A hunter tier list for the Hunting Grounds playtest, every hunter&apos;s kit with its real numbers, a record of how each kit changed between builds, and the status effects reference.
                </p>
                <Link href="/games/void-hunters/guides" className="overview-link" prefetch={false}>Explore Void Hunters →</Link>
              </div>
            )}
            {PUBLIC_SECTIONS.invokers && (
              <div className="game-overview-card">
                <h3>Invokers: Titan Legacy</h3>
                <p>
                  Every Invoker and Titan with full kits at all eleven levels, stats and tolerances, the rankings for each boss, and patch coverage.
                </p>
                <Link href="/games/invokers/guides" className="overview-link" prefetch={false}>Explore Invokers →</Link>
              </div>
            )}
            {PUBLIC_SECTIONS.godforge && (
              <div className="game-overview-card">
                <h3>Godforge</h3>
                <p>
                  A pre-launch hero database with kits, stats by rank, ascension and awakening bonuses, dungeon pages and a hero tier list.
                </p>
                <Link href="/games/godforge" className="overview-link" prefetch={false}>Explore Godforge →</Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
