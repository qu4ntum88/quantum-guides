import TakeBody from '@/src/dcdl/components/TakeBody'
import data from '@/src/dcdl/data/how-i-rank.json'

type Videos = Record<string, { title: string; date: string }>

const fmt = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Quantum's "How I rank" note under a tier list, with the videos it comes from. Text: how-i-rank.json. */
export default function HowIRank({ list }: { list: 'champions' | 'legacy' }) {
  const { title, text, sources } = data[list]
  const videos = data.videos as Videos
  return (
    <section style={{ padding: '1rem 0 3rem' }}>
      <div className="container" style={{ maxWidth: 860 }}>
        <h2 style={{ fontFamily: 'Unbounded, sans-serif', fontSize: '1.1rem', color: 'var(--gold, #f5c518)', margin: '0 0 0.8rem' }}>
          {title}
        </h2>
        <div style={{ color: '#cfcae0', fontSize: '0.95rem' }}>
          <TakeBody text={text} />
        </div>
        <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#8a86a0' }}>
          From my videos:{' '}
          {sources.map((id, i) => (
            <span key={id}>
              {i > 0 && ' · '}
              <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                {videos[id]?.title ?? id}
              </a>{' '}
              ({fmt(videos[id]?.date ?? '')})
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}
