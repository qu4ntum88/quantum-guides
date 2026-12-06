import TakeBody from '@/src/dcdl/components/TakeBody'
import Fold from '@/src/dcdl/components/Fold'
import type { HistoryEntry, HistoryKind } from '@/src/dcdl/lib/history-db'
import './history.css'

export const HISTORY_KINDS: Record<HistoryKind, { label: string; color: string }> = {
  release: { label: 'Release', color: '#f5c542' },
  rework: { label: 'Rework', color: '#a855f7' },
  buff: { label: 'Buff', color: '#22c55e' },
  nerf: { label: 'Nerf', color: '#ef4444' },
  rerun: { label: 'Rerun', color: '#3b82f6' },
  change: { label: 'Change', color: '#94a3b8' },
}

const fmt = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })

/**
 * A champion's or legacy piece's History: dated entries, newest first, each
 * written like a short post with Quantum's take underneath. Renders nothing until
 * at least one entry has been approved.
 */
export default function EntityHistory({
  name, entries, headingId = 'history-heading', level = 2, plain = false,
}: { name: string; entries: HistoryEntry[]; headingId?: string; level?: 2 | 3; plain?: boolean }) {
  if (entries.length === 0) return null
  const Heading = level === 3 ? 'h3' : 'h2'
  const EntryHeading = level === 3 ? 'h4' : 'h3'
  const list = (
      <ol className="eh-list">
        {entries.map((e) => {
          const k = HISTORY_KINDS[e.kind] ?? HISTORY_KINDS.change
          return (
            <li key={e.id} className="eh-entry" style={{ '--eh-c': k.color } as React.CSSProperties}>
              <article>
                <header className="eh-head">
                  <span className="eh-kind">{k.label}</span>
                  <time dateTime={e.eventDate}>{fmt(e.eventDate)}</time>
                  {e.servers && <span className="eh-servers">{e.servers}</span>}
                </header>
                <EntryHeading className="eh-title">{e.title}</EntryHeading>
                {e.body && <TakeBody text={e.body} />}
                {e.take && (
                  <div className="eh-take">
                    <div className="eh-take-label">Quantum&apos;s take</div>
                    <TakeBody text={e.take} />
                  </div>
                )}
                <footer className="eh-byline">By {e.author}</footer>
              </article>
            </li>
          )
        })}
      </ol>
  )
  if (plain) {
    return (
      <section className="eh" aria-labelledby={headingId}>
        <Heading id={headingId}>{name} History</Heading>
        {list}
      </section>
    )
  }
  const latest = entries[0]
  return (
    <Fold
      id="history"
      titleId={headingId}
      className="eh"
      kicker="Changes over time"
      title={`${name} History`}
      teaser={`${entries.length} dated ${entries.length === 1 ? 'entry' : 'entries'} · latest: ${latest.title} (${fmt(latest.eventDate)})`}
    >
      {list}
    </Fold>
  )
}
