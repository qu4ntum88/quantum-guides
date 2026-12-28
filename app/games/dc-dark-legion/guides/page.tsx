import '../../godforge/game.css'
import PatchNotesTeaser from '@/src/dcdl/components/PatchNotesTeaser'
import GuideTagFilter from '@/src/dcdl/components/guide/GuideTagFilter'
import { tagAttr } from '@/src/dcdl/components/guide/tag-attr'
import { getGuidesList, getGameInfo, getInfographics, getPatchNotes } from '@/src/dcdl/lib/content-db'
import { getBaseSkins } from '@/src/dcdl/lib/base-skins'
import JsonLd from '@/app/components/JsonLd'
import { pageMeta, breadcrumbLd, DCDL_CRUMB } from '@/src/lib/seo'
import HubLogos from '@/src/qgg/components/HubLogos'

// Read published content from Supabase (with a file fallback); refresh at most
// once a minute so editor changes appear without a redeploy.
export const revalidate = 86400 // admin saves revalidate on demand (src/lib/revalidate-site.ts)

const GUIDE_GRADIENTS = [
  'linear-gradient(135deg, #0a1628 0%, #1a0a2e 100%)',
  'linear-gradient(135deg, #1a0a10 0%, #0a1628 100%)',
  'linear-gradient(135deg, #0d1f0d 0%, #1a1628 100%)',
  'linear-gradient(135deg, #1a1400 0%, #0a1020 100%)',
]

const secTitle: React.CSSProperties = {
  fontFamily: 'Unbounded, sans-serif', fontSize: '0.65rem', fontWeight: 700,
  letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)',
  borderBottom: '1px solid rgba(204,164,83,0.2)', paddingBottom: '0.5rem', marginBottom: '0.85rem',
}

const PATH = '/games/dc-dark-legion/guides'

export async function generateMetadata() {
  const { gameCodes } = await getGameInfo()
  return pageMeta({
    title: gameCodes.length > 0 ? 'DC: Dark Legion Guides, Codes & Updates' : 'DC: Dark Legion Guides & Updates',
    description:
      "Written DC: Dark Legion guides by Quantum, what's in the latest update" +
      (gameCodes.length > 0 ? ', active game codes' : '') +
      ', the newest server, and links to every tier list, team and planning tool on the site.',
    path: PATH,
  })
}

export default async function GuidesPage() {
  const guides = await getGuidesList()
  const { latestServer, gameCodes } = await getGameInfo()
  const patchEntries = await getPatchNotes()
  const latestPatch = patchEntries[0] ?? null
  const infographicsCount = (await getInfographics()).length
  const baseSkins = getBaseSkins()
  const newestSkin = baseSkins[0] ?? null

  const featured = guides[0] ?? null
  const remaining = guides.slice(1)

  const hasSidebar = true

  return (
    <main style={{ '--game-accent': '#4f8ef7' } as React.CSSProperties}>
      <JsonLd data={breadcrumbLd([DCDL_CRUMB])} />
      <section className="gh-hero">
        <div className="container">
          <p className="gh-overline">Game Hub</p>
          <h1 className="gh-hero-title">DC: Dark Legion Guides</h1>
          <p className="gh-hero-sub">
            Strategy game set in the DC Universe — idle RPG with base-building, champion collection, and PvP combat across iconic Gotham.
          </p>
          <div className="gh-hero-divider" />
        </div>
      </section>

      <section style={{ padding: '2rem 0 4rem' }}>
        <div className="container">

          <GuideTagFilter />

          {/* Featured Guide */}
          {featured && (
            <a
              data-guide-tags={tagAttr(featured.tags)}
              href={`/games/dc-dark-legion/guides/${featured.id}`}
              style={{ display: 'block', textDecoration: 'none', marginBottom: '2rem' }}
            >
              <div style={{
                position: 'relative',
                height: '260px',
                borderRadius: '1rem',
                overflow: 'hidden',
                background: '#0a0a14',
                border: '1px solid rgba(79,142,247,0.3)',
                boxShadow: '0 0 0 1px rgba(79,142,247,0.08)',
              }}>
                {featured.coverImage ? (
                  <img
                    src={featured.coverImage}
                    alt=""
                    aria-hidden="true"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }}
                  />
                ) : (
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(135deg, #071422 0%, #130a28 40%, #071422 100%)',
                  }} />
                )}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 60%, rgba(0,0,0,0.15) 100%)',
                }} />
                <div style={{ position: 'relative', zIndex: 1, padding: '2rem 2.5rem', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', maxWidth: '640px' }}>
                  <div style={{
                    fontFamily: 'Unbounded, sans-serif', fontSize: '0.5rem', fontWeight: 700,
                    color: '#4f8ef7', letterSpacing: '0.18em', textTransform: 'uppercase',
                    marginBottom: '0.6rem',
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                  }}>
                    <span style={{ display: 'inline-block', width: '1.5rem', height: '2px', background: '#4f8ef7', flexShrink: 0 }} />
                    Featured Guide
                  </div>
                  <h2 style={{
                    margin: '0 0 0.6rem',
                    fontFamily: 'Unbounded, sans-serif',
                    fontSize: 'clamp(1.1rem, 2.5vw, 1.6rem)',
                    fontWeight: 800,
                    color: '#fff',
                    lineHeight: 1.25,
                  }}>
                    {featured.title}
                  </h2>
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.72rem', color: '#888', marginBottom: featured.description ? '0.6rem' : 0 }}>
                    {featured.pubDate && <span>{featured.pubDate}</span>}
                    {featured.author && <span>by {featured.author}</span>}
                  </div>
                  {featured.description && (
                    <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.6, maxWidth: '480px' }}>
                      {featured.description}
                    </p>
                  )}
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                    fontFamily: 'Unbounded, sans-serif', fontSize: '0.65rem', fontWeight: 700,
                    color: 'var(--gold)', letterSpacing: '0.05em',
                  }}>
                    Read Guide →
                  </span>
                </div>
              </div>
            </a>
          )}

          {/* Two-column layout: main + sidebar */}
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>

            {/* Main column */}
            <div style={{ flex: '1 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

              {/* Latest update: date, title and section headings only (no copied notes) */}
              {latestPatch && (
                <PatchNotesTeaser
                  title={latestPatch.title}
                  body={latestPatch.body}
                  date={latestPatch.publishedAt}
                  allHref={patchEntries.length > 1 ? '/games/dc-dark-legion/patch-notes' : undefined}
                />
              )}

              {/* Written Guides Grid */}
              {(remaining.length > 0 || guides.length > 0) && (
                <div>
                  <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Written Guides</h2>
                  {remaining.length === 0 && guides.length === 1 ? (
                    <p style={{ color: '#555', fontSize: '0.85rem', fontStyle: 'italic' }}>More guides coming soon.</p>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                      gap: '1rem',
                    }}>
                      {remaining.map((guide, idx) => (
                        <a
                          key={guide.id}
                          data-guide-tags={tagAttr(guide.tags)}
                          href={`/games/dc-dark-legion/guides/${guide.id}`}
                          className="gh-guide-card"
                        >
                          <div style={{
                            width: '100%',
                            aspectRatio: '16/9',
                            background: guide.coverImage ? '#000' : GUIDE_GRADIENTS[idx % GUIDE_GRADIENTS.length],
                            overflow: 'hidden',
                            flexShrink: 0,
                          }}>
                            {guide.coverImage && (
                              <img
                                src={guide.coverImage}
                                alt=""
                                aria-hidden="true"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.7 }}
                              />
                            )}
                          </div>
                          <div style={{ padding: '0.9rem 1rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1 }}>
                            <div style={{
                              fontFamily: 'Unbounded, sans-serif',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              color: '#e8e8e8',
                              lineHeight: 1.35,
                            }}>
                              {guide.title}
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.65rem', color: '#555' }}>
                              {guide.pubDate && <span>{guide.pubDate}</span>}
                              {guide.author && <span>by {guide.author}</span>}
                            </div>
                            {guide.description && (
                              <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#777', lineHeight: 1.5, flex: 1 }}>
                                {guide.description}
                              </p>
                            )}
                            <div style={{ marginTop: '0.5rem', fontSize: '0.62rem', color: 'var(--gold)', fontFamily: 'Unbounded, sans-serif', letterSpacing: '0.04em' }}>
                              Read →
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sidebar */}
            {hasSidebar && (
              <div style={{
                width: '260px',
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                position: 'sticky',
                top: '5.5rem',
                alignSelf: 'flex-start',
              }}>
                {latestServer && (
                  <div className="card">
                    <div style={secTitle}>Latest Server</div>
                    <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, fontFamily: 'Unbounded, sans-serif', color: '#fff', lineHeight: 1.2 }}>
                      {latestServer}
                    </p>
                  </div>
                )}
                {gameCodes.length > 0 && (
                  <div className="card">
                    <div style={secTitle}>Active Game Codes</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {gameCodes.map((code: string) => (
                        <span key={code} style={{
                          fontFamily: 'Unbounded, sans-serif',
                          fontWeight: 800,
                          fontSize: '0.82rem',
                          color: 'var(--gold)',
                          background: 'rgba(204,164,83,0.08)',
                          border: '1px solid rgba(204,164,83,0.35)',
                          borderRadius: '0.375rem',
                          padding: '0.45rem 0.75rem',
                          letterSpacing: '0.04em',
                          display: 'block',
                          textAlign: 'center',
                          wordBreak: 'break-all',
                        }}>
                          {code}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Infographics sidebar link */}
                <a href="/games/dc-dark-legion/infographics" style={{ display: 'block', textDecoration: 'none' }}>
                  <div className="card" style={{ borderTop: '2px solid rgba(79,142,247,0.4)', transition: 'border-color 0.2s, box-shadow 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>📊</span>
                      <span style={{ fontFamily: 'Unbounded, sans-serif', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                        Infographics
                      </span>
                    </div>
                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.75rem', color: '#666', lineHeight: 1.5 }}>
                      Charts, tables, and visual guides curated by Quantum and fellow creators.
                      {infographicsCount > 0 && ` ${infographicsCount} available.`}
                    </p>
                    <span style={{ fontFamily: 'Unbounded, sans-serif', fontSize: '0.6rem', fontWeight: 700, color: '#4f8ef7', letterSpacing: '0.04em' }}>
                      Browse All →
                    </span>
                  </div>
                </a>

                {/* Base Skins sidebar link */}
                <a href="/games/dc-dark-legion/base-skins" style={{ display: 'block', textDecoration: 'none' }}>
                  <div className="card" style={{ borderTop: '2px solid rgba(204,164,83,0.45)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {newestSkin?.icon && <img src={newestSkin.icon} alt="" style={{ width: 32, height: 32, objectFit: 'contain' }} />}
                      <span style={{ fontFamily: 'Unbounded, sans-serif', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                        Base Skins
                      </span>
                    </div>
                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.75rem', color: '#666', lineHeight: 1.5 }}>
                      Owned and equipped bonuses for all {baseSkins.length} base skins
                      {newestSkin && `, including ${newestSkin.name}`}.
                    </p>
                    <span style={{ fontFamily: 'Unbounded, sans-serif', fontSize: '0.6rem', fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.04em' }}>
                      Compare All →
                    </span>
                  </div>
                </a>
              </div>
            )}

          </div>
        </div>
      </section>
      <HubLogos game="dcdl" />
    </main>
  )
}
