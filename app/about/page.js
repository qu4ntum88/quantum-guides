import Link from 'next/link'
import './about.css'
import { pageMeta } from '@/src/lib/seo'

export const metadata = pageMeta({
  title: 'About Quantum',
  description:
    'Quantum is a gacha and strategy game content creator behind Quantum Game Guides: DC: Dark Legion tier lists, team building, guides and YouTube videos, plus Void Hunters, Invokers and Godforge.',
  path: '/about',
})

export const revalidate = 3600

async function getLatestQuantumVideo() {
  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=UCu4ftCdHwu6imYFbjIUAbhg&maxResults=1&order=date&type=video&key=${process.env.YOUTUBE_API_KEY}`
    )
    const data = await res.json()
    return data.items?.[0]?.id?.videoId ?? null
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
              <h2>Who I Am</h2>
              <p>
                Quantum is a gaming content creator focused primarily on mobile hero collector RPGs. He covers DC: Dark Legion first and foremost, plus Void Hunters, Invokers: Titan Legacy and Godforge — games where team-building, progression knowledge, and up-to-date tier information actually matter. When he&apos;s not grinding out guides or making videos, you can find him enjoying an ice cold Mountain Dew Baja Blast Zero and playing World of Warcraft: Forever.
              </p>
              <p>
                This site exists because good game information is scattered, outdated, or locked behind Discord walls. The goal is to keep it organized, honest, and community-driven — with live tier voting so the wisdom-of-the-crowd stays current as metas shift.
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
          <h2 className="site-section-heading">What You&apos;ll Find Here</h2>
          <p className="site-section-intro">
            Quantum Game Guides covers DC: Dark Legion in depth, with lighter coverage of three newer games: character databases, tier lists, community voting, status effect references, interactive planning tools, and written guides. Only content that is already live in each game goes on the site.
          </p>
          <div className="games-overview">
            <div className="game-overview-card">
              <h3>DC: Dark Legion</h3>
              <p>
                Quantum&apos;s champion and legacy tier lists with a written take on every champion, best teams, Combat Cycle boss guides, Supreme Commander tables, event and Bleed history, a stat calculator on every champion page, and the Battle for Gotham planner.
              </p>
              <Link href="/games/dc-dark-legion/guides" className="overview-link" prefetch={false}>Explore DCDL →</Link>
            </div>
            <div className="game-overview-card">
              <h3>Void Hunters</h3>
              <p>
                A hunter tier list for the Hunting Grounds playtest, every hunter&apos;s kit with its real numbers, a record of how each kit changed between builds, and the status effects reference.
              </p>
              <Link href="/games/void-hunters/guides" className="overview-link" prefetch={false}>Explore Void Hunters →</Link>
            </div>
            <div className="game-overview-card">
              <h3>Invokers: Titan Legacy</h3>
              <p>
                Every Invoker and Titan with full kits at all eleven levels, stats and tolerances, the rankings for each boss, and patch coverage.
              </p>
              <Link href="/games/invokers/guides" className="overview-link" prefetch={false}>Explore Invokers →</Link>
            </div>
            <div className="game-overview-card">
              <h3>Godforge</h3>
              <p>
                A pre-launch hero database with kits, stats by rank, ascension and awakening bonuses, dungeon pages and a hero tier list.
              </p>
              <Link href="/games/godforge" className="overview-link" prefetch={false}>Explore Godforge →</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
