import type { ReactNode } from 'react'
import './fold.css'

/**
 * A collapsible page section (champion pages). Native <details>, so it needs no JavaScript,
 * works with the keyboard, and the folded text stays in the HTML for search engines.
 * The summary bar shows the section title plus a one-line teaser of what's inside.
 * `FoldHashOpener` opens a fold when the URL points at it (#legacy, #lore…).
 */
export default function Fold({
  id, title, titleId, teaser, art, kicker, defaultOpen = false, className = '', children,
}: {
  id: string
  title: ReactNode
  /** id for the <h2>, for aria-labelledby and existing links. */
  titleId?: string
  /** One line on what's inside, shown on the closed bar. */
  teaser?: ReactNode
  /** Small image on the bar (e.g. a legacy piece). */
  art?: string | null
  /** Small label above the title. */
  kicker?: ReactNode
  defaultOpen?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <details id={id} className={`fold ${className}`.trim()} open={defaultOpen || undefined}>
      <summary className="fold__bar">
        {art && (
          <span className="fold__art" aria-hidden="true">
            <img src={art} alt="" loading="lazy" />
          </span>
        )}
        <span className="fold__heading">
          {kicker && <span className="fold__kicker">{kicker}</span>}
          <h2 id={titleId} className="fold__title">{title}</h2>
          {teaser && <span className="fold__teaser">{teaser}</span>}
        </span>
        <span className="fold__cue" aria-hidden="true">
          <span className="fold__cue-text" />
          <span className="fold__chev" />
        </span>
      </summary>
      <div className="fold__body">{children}</div>
    </details>
  )
}
