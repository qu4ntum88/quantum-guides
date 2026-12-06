/** "2026-11-17" → "Nov 17, 2026" (UTC, so the day never shifts). */
export function fmtDay(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`)
  if (isNaN(+d)) return iso
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** The "Updated" date is shown only when a published guide changed after its publish day. */
export function guideUpdated(pubDate: string | null, editedOn: string | null): string | null {
  return editedOn && (!pubDate || editedOn > pubDate) ? editedOn : null
}
