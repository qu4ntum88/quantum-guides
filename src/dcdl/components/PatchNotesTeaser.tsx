import Link from 'next/link'

/**
 * A short "what's in this update" card: date, title and the section headings of an official
 * patch note, never its full text. The developers' notes are not republished on the site
 * (AdSense: scraped content); the full text stays in Supabase (`patch_notes`, `game_posts`).
 */

const BOILERPLATE = /^(DC: Dark Legion is updating|Reminder:|Check out|Hello @)/i
const DANGLING_END = /\b(?:to|for|the|a|an|with|in|on|of|and|or|from|by|at|as|into|that|which)$/i

/** Section headings of a plain-text patch note: a non-bullet line followed by a bullet line. */
export function patchHeadings(body: string, max = 8): string[] {
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean)
  const out: string[] = []
  for (let i = 0; i < lines.length - 1 && out.length < max; i++) {
    const l = lines[i]
    if (/^[-•*]/.test(l) || BOILERPLATE.test(l) || l.length > 110) continue
    if (!/^[-•*]/.test(lines[i + 1])) continue
    const clean = l
      .replace(/<[^>]*>/g, '')
      .replace(/^#+\s*/, '')
      .replace(/\s*\((?:Available|Requires|Starts|Ends)[^)]*\)/gi, '')
      .replace(/[\p{Extended_Pictographic}️*[\]]/gu, '')
      .replace(/:\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!clean || clean.length > 75 || DANGLING_END.test(clean)) continue
    if (!out.includes(clean)) out.push(clean)
  }
  return out
}

export function fmtPatchDate(d: string | null | undefined): string {
  if (!d) return ''
  const t = new Date(d.slice(0, 10) + 'T00:00:00Z')
  return Number.isNaN(t.getTime())
    ? d
    : t.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
}

export default function PatchNotesTeaser({
  title, body, date, label = 'Latest update', allHref,
}: {
  title: string | null
  body: string
  date: string | null
  label?: string
  /** Link to the list of every update. */
  allHref?: string
}) {
  const heads = patchHeadings(body)
  const when = fmtPatchDate(date)
  return (
    <div className="card pnt">
      <div className="pnt__top">
        <span className="pnt__label">{label}</span>
        {allHref && <a href={allHref} className="pnt__all">All updates →</a>}
      </div>
      <h3 className="pnt__title">{title && title !== 'Patch Notes' ? title : 'Patch notes'}</h3>
      {when && <p className="pnt__date">Released {when}</p>}
      {heads.length > 0 && (
        <>
          <p className="pnt__in">In this update:</p>
          <ul className="pnt__list">{heads.map((h) => <li key={h}>{h}</li>)}</ul>
        </>
      )}
      <p className="pnt__note">The full notes are in the game&apos;s news panel and the official Discord.</p>
    </div>
  )
}
