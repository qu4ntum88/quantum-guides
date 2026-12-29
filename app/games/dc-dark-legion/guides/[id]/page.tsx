import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getGuide, getGuidesFull } from '@/src/dcdl/lib/content-db'
import { guideExcerpt, renderGuideBody } from '@/src/dcdl/lib/guide-render'
import { addGuideShots } from '@/src/dcdl/lib/screenshots'
import GuideBody from '@/src/dcdl/components/guide/GuideBody'
import JsonLd from '@/app/components/JsonLd'
import { fmtDay, guideUpdated } from '@/src/lib/guide-dates'
import { pageMeta, articleLd, breadcrumbLd, DCDL_CRUMB } from '@/src/lib/seo'
import '../../../godforge/game.css'

// Read published guides from Supabase (with a file fallback); refresh at most
// once a minute so editor changes appear without a redeploy. Guides created
// after build time render on-demand (dynamicParams defaults to true).
// Only DCDL guides live here: getGuide() defaults to game 'dcdl', so another
// game's guide id 404s at this URL.
export const revalidate = 86400 // admin saves revalidate on demand (src/lib/revalidate-site.ts)

export async function generateStaticParams() {
  const guides = await getGuidesFull()
  return guides.map((g) => ({ id: g.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const guide = await getGuide(id)
  if (!guide) return {}
  return pageMeta({
    // The game name is added only where the title lacks it, in brackets, so titles don't all end in the
    // same phrase.
    title: /dark legion|dcdl/i.test(guide.title) ? guide.title : `${guide.title} (DC: Dark Legion)`,
    description: guide.description || guideExcerpt(guide.body),
    path: `/games/dc-dark-legion/guides/${guide.id}`,
    // opengraph-image.tsx builds the share card; the cover is hero art for under the title.
    image: false,
    type: 'article',
    tags: guide.tags,
    published: guide.pubDate,
    modified: guideUpdated(guide.pubDate, guide.editedOn),
  })
}

export default async function GuideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const guide = await getGuide(id)
  if (!guide) return notFound()

  const { html, headings } = await renderGuideBody(guide.body)
  const { coverImage, title, tags, pubDate, author } = guide
  const updated = guideUpdated(guide.pubDate, guide.editedOn)

  return (
    <main style={{ '--game-accent': 'var(--gold)' } as React.CSSProperties}>
      <JsonLd
        data={[
          breadcrumbLd([DCDL_CRUMB, [guide.title, `/games/dc-dark-legion/guides/${guide.id}`]]),
          articleLd({
            title: guide.title,
            description: guide.description,
            path: `/games/dc-dark-legion/guides/${guide.id}`,
            image: guide.coverImage,
            author: guide.author,
            published: guide.pubDate,
            modified: guideUpdated(guide.pubDate, guide.editedOn),
            tags: guide.tags,
            video: guide.videoId ? { id: guide.videoId, title: guide.title, uploaded: guide.pubDate } : null,
          }),
        ]}
      />

      {/* ── Hero header ─────────────────────────────────────────────────────── */}
      <section className="gh-hero">
        {coverImage && (
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${coverImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.55,
            zIndex: 0,
          }} />
        )}
        <div className="container">
          {tags.length > 0 && (
            <span className="gh-overline">{tags[0]}</span>
          )}
          {title && (
            <h1 className="gh-hero-title" style={{ fontSize: 'clamp(1.4rem, 3.5vw, 2.2rem)' }}>
              {title}
            </h1>
          )}
          {(pubDate || author) && (
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
              {pubDate && (
                <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.5)' }}>
                  Published <time dateTime={pubDate}>{fmtDay(pubDate)}</time>
                  {updated && (
                    <> · Updated <time dateTime={updated}>{fmtDay(updated)}</time></>
                  )}
                </span>
              )}
              {author && (
                <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.5)' }}>
                  by <Link href="/about" prefetch={false} style={{ color: 'inherit' }}>{author}</Link>
                </span>
              )}
            </div>
          )}
          <div className="gh-hero-divider" />
          <div className="gh-hero-back">
            <Link prefetch={false} href="/games/dc-dark-legion/guides" className="btn">← Back to Guides</Link>
          </div>
        </div>
      </section>

      <GuideBody guide={guide} html={addGuideShots(guide.id, html)} headings={headings} />
    </main>
  )
}
