import { pageMeta } from '@/src/lib/seo'

// The planner page is a client component, so its metadata lives here.
export const metadata = pageMeta({
  title: 'DC: Dark Legion Battle for Gotham Planner',
  description:
    'Free interactive Battle for Gotham and Ultimate Battle for Gotham map planner for DC: Dark Legion. Place up to 100 league bases, group them by squad, link them to City Hall and armories, and export or share the layout.',
  path: '/games/dc-dark-legion/ship-combat-guides',
})

// Server-rendered explanation under the tool, so the page says what it is for and how to use it
// (the in-tool Instructions modal only renders when opened). Keep it in step with that modal.
export default function ShipCombatLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <section className="container" style={{ maxWidth: 820, padding: '1rem 1.25rem 3.5rem', color: '#cfcadc', lineHeight: 1.65 }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>What this planner is for</h2>
        <p>
          In Battle for Gotham and Ultimate Battle for Gotham, a league has to agree where each member&apos;s base goes
          around City Hall, the plazas and the armories, and that usually means screenshots and a lot of chat messages.
          This planner lets one person lay out the whole league on a copy of the map, then share a link or an image so
          everyone knows which tile is theirs.
        </p>
        <h2 style={{ fontSize: '1.15rem', margin: '1.5rem 0 0.75rem' }}>How to use it</h2>
        <ul style={{ paddingLeft: '1.2rem', display: 'grid', gap: '0.4rem' }}>
          <li>Pick <strong>Battle</strong> or <strong>Ultimate</strong> at the top. Each map keeps its own layout, and Ultimate has two extra armories.</li>
          <li>Add bases one at a time from the roster, or import up to 100 names at once from a CSV or Excel file (names in column A).</li>
          <li>Drag a base to move it. It snaps to buildable tiles and won&apos;t land on another base. Select several bases to move them together.</li>
          <li>Put bases into up to eight colour groups (squads) and rename the groups to match your league&apos;s teams.</li>
          <li>Use <strong>Building Links</strong> to tie a base or a whole group to City Hall or an armory; the map draws the route.</li>
          <li>Plazas and armories carry numbers, so you can call targets in chat (&ldquo;group 2 to Armory 3&rdquo;).</li>
          <li>Undo and redo with Ctrl+Z and Ctrl+Y, copy a layout from one map to the other, and right-click (or press and hold) a base for quick edits.</li>
        </ul>
        <h2 style={{ fontSize: '1.15rem', margin: '1.5rem 0 0.75rem' }}>Sharing a layout</h2>
        <p>
          <strong>Share</strong> gives a short code or a link that opens the same layout for anyone, with nothing to sign
          up for. <strong>Export</strong> saves a PNG with the map, a legend and the grouped roster, ready to post in your
          league&apos;s Discord. Your layout is saved in your own browser, so it is still there next time you open the page.
        </p>
      </section>
    </>
  )
}
