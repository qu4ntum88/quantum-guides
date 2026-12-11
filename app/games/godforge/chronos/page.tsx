import fs from 'fs'
import path from 'path'
import { pageMeta } from '@/src/lib/seo'
import WorldHero from '@/src/qgg/components/WorldHero'
import ChronosView, { type ChronosData } from '@/src/gf/components/ChronosView'
import '../game.css'
import '../dungeons/dungeons.css'
import './chronos.css'

export const metadata = pageMeta({
  title: 'Chronos (Godforge Pantheon Boss): Today\'s Version, Kits & Rewards',
  description: 'Godforge\'s Pantheon boss Chronos changes every day. Which version is up today, the five-day calendar, every version\'s kit, Time Seals, Epoch Targets and rewards.',
  path: '/games/godforge/chronos',
  // Built from our own game-data export (scripts/sync-gf-chronos.mjs) with no strategy of Quantum's yet,
  // so it stays out of search like the dungeon pages until he adds his own.
  noindex: true,
})

function getChronos(): ChronosData | null {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/gf/data/chronos.json'), 'utf8')) } catch { return null }
}

export default function ChronosPage() {
  const data = getChronos()
  return (
    <main>
      <WorldHero
        world="godforge"
        overline="Pantheon Boss"
        title="Chronos"
        sub="A different Chronos every day: five versions, one for each affinity, on a five-day cycle. Today's version, the calendar, every kit and the rewards."
      />
      <div className="container chr-wrap">
        {data ? <ChronosView data={data} /> : <p className="w-muted">Chronos data isn&apos;t available yet.</p>}
      </div>
    </main>
  )
}
