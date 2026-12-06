import Link from 'next/link'
import JsonLd from '@/app/components/JsonLd'
import { pageMeta, breadcrumbLd, DCDL_CRUMB } from '@/src/lib/seo'
import PatchNotesTeaser from '@/src/dcdl/components/PatchNotesTeaser'
import { getPatchNotes } from '@/src/dcdl/lib/content-db'
import '../../godforge/game.css'

export const revalidate = 86400 // admin saves revalidate on demand (src/lib/revalidate-site.ts)

const PATH = '/games/dc-dark-legion/patch-notes'

export const metadata = pageMeta({
  title: 'DC: Dark Legion Updates',
  description: 'Every DC: Dark Legion update since 2024, newest first, with what each one contained.',
  path: PATH,
  // The developers' notes aren't republished here (only dates and section headings), so
  // this list stays out of search. The full text is kept in Supabase.
  noindex: true,
})

function formatDate(d: string | null): string {
  if (!d) return ''
  const parsed = new Date(d + 'T00:00:00Z')
  if (Number.isNaN(parsed.getTime())) return d
  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
}

export default async function PatchNotesArchivePage() {
  const entries = await getPatchNotes()

  return (
    <main style={{ '--game-accent': '#4f8ef7' } as React.CSSProperties}>
      <JsonLd data={breadcrumbLd([DCDL_CRUMB, ['Updates', PATH]])} />
      <section className="gh-hero">
        <div className="container">
          <p className="gh-overline">DC: Dark Legion</p>
          <h1 className="gh-hero-title">Updates</h1>
          <p className="gh-hero-sub">
            Every DC: Dark Legion update since 2024, newest first, with what each one contained. The full notes are in the game&rsquo;s news panel and the official Discord.
          </p>
          <div className="gh-hero-divider" />
          <div style={{ marginTop: '1rem' }}>
            <Link prefetch={false} href="/games/dc-dark-legion/guides" style={{ fontSize: '0.78rem', color: 'var(--gold)', opacity: 0.85, textDecoration: 'none' }}>
              ← Hub
            </Link>
          </div>
        </div>
      </section>

      <section style={{ padding: '2rem 0 4rem' }}>
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '820px' }}>
          {entries.length === 0 && (
            <p style={{ color: '#777', fontStyle: 'italic' }}>No patch notes yet.</p>
          )}
          {entries.map((entry, i) => (
            <PatchNotesTeaser
              key={entry.id}
              title={entry.title}
              body={entry.body}
              date={entry.publishedAt}
              label={i === 0 ? 'Latest update' : formatDate(entry.publishedAt) || 'Update'}
            />
          ))}
        </div>
      </section>
    </main>
  )
}
