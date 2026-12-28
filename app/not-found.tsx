import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Page Not Found | Quantum Game Guides',
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return (
    <main style={{ padding: '5rem 1rem 6rem' }}>
      <div className="container" style={{ maxWidth: '640px', textAlign: 'center' }}>
        <p style={{ fontFamily: 'Unbounded, sans-serif', fontSize: '0.72rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '0.75rem' }}>
          404 · Not Found
        </p>
        <h1 style={{ fontFamily: 'Unbounded, sans-serif', fontSize: 'clamp(1.6rem, 4vw, 2.3rem)', margin: '0 0 1rem', color: '#fff' }}>
          That page isn&apos;t here
        </h1>
        <p style={{ color: '#b4b4c6', lineHeight: 1.7, marginBottom: '2rem' }}>
          The page you&apos;re looking for may have moved, been retired, or isn&apos;t publicly available right now.
          You can jump back into our DC: Dark Legion tier lists and guides below.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center' }}>
          <Link href="/" className="btn">Home</Link>
          <Link href="/games/dc-dark-legion/guides" className="btn">DC: Dark Legion Guides</Link>
          <Link href="/games/dc-dark-legion/champion-tier-list" className="btn">Champion Tier List</Link>
          <Link href="/games/dc-dark-legion/legacy-tier-list" className="btn">Legacy Tier List</Link>
        </div>
      </div>
    </main>
  )
}
