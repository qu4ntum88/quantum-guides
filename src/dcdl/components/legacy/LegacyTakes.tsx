// Every legacy take as text on the legacy tier list, grouped by tier. Server-rendered,
// because the pop-up's copy is not in the page's HTML.

import { LEGACY_TAKE_NOTE } from '../../lib/legacy-links'
import OpenPieceButton from './OpenPieceButton'

export type LegacyTake = { id: string; name: string; image: string | null; tier: string | null; take: string }

export default function LegacyTakes({ tiers, takes }: { tiers: readonly string[]; takes: LegacyTake[] }) {
  const groups = [
    ...tiers.map((t) => ({ title: `${t} tier`, items: takes.filter((x) => x.tier === t) })),
    { title: 'Not ranked', items: takes.filter((x) => !tiers.includes(x.tier ?? '')) },
  ].filter((g) => g.items.length > 0)
  if (groups.length === 0) return null

  return (
    <section style={{ padding: '0 0 2rem' }}>
      <div className="container">
        <div className="legacy-intro">
          <h2>Quantum&apos;s Take on every legacy piece*</h2>
          {groups.map((g) => (
            <div key={g.title}>
              <h3 className="ltk-tier">{g.title}</h3>
              {g.items.map((x) => (
                <article key={x.id} className="ltk-item">
                  {x.image && <img src={x.image} alt="" loading="lazy" />}
                  <div>
                    <h4><OpenPieceButton id={x.id} name={x.name} /></h4>
                    <p>{x.take}</p>
                  </div>
                </article>
              ))}
            </div>
          ))}
          <p className="ltk-note">* {LEGACY_TAKE_NOTE}</p>
        </div>
      </div>
    </section>
  )
}
