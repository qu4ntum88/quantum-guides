import fs from 'fs'
import path from 'path'
import { pageMeta } from '@/src/lib/seo'
import WorldHero from '@/src/qgg/components/WorldHero'
import DungeonBrowser, { type DungeonCard } from '@/src/gf/components/DungeonBrowser'
import '../game.css'
import './dungeons.css'

export const metadata = pageMeta({
  title: 'Godforge Dungeons: Every Dungeon & Boss Guide',
  description: 'Every Godforge dungeon: Ascension, Weapon, Armor and Gold. The boss, its kit, the game\'s boss guide, stage count and rewards for each.',
  path: '/games/godforge/dungeons',
  // Boss kits, stages and rewards are built from our own game-file export (scripts/sync-gf-dungeons.mjs),
  // but there's no strategy of Quantum's on them yet, so these pages stay out of search until he adds it.
  noindex: true,
})

type Dungeon = {
  name: string
  slug: string
  category: DungeonCard['category']
  affinity: string | null
  stage_count: number
  image_url: string | null
  new_in_beta2?: DungeonCard['newInBeta2']
  boss: { name: string }
}

type StageFile = {
  dungeons: Record<string, {
    stages: { reward_summary: { drops: { type: string }[]; guaranteed: { type: string }[] } }[]
    reward_icons: Record<string, { name: string; icon_url: string | null }>
  }>
}

const readJson = <T,>(file: string, fallback: T): T => {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/gf/data', file), 'utf8')) } catch { return fallback }
}

// Every dungeon drops Account XP, Hero EXP and Gold, and Aetherstones are a side drop: the card shows
// what the dungeon is farmed for (alchemy stones, Ryvenite, Godsteel …), as the in-game card does.
const SIDE = new Set(['account_xp', 'heroxp', 'gold', 'mortalaetherstone', 'ancestralaetherstone'])

function headlineRewards(d: Dungeon, stages: StageFile['dungeons'][string] | undefined) {
  if (!stages) return []
  const last = stages.stages[stages.stages.length - 1]
  const types = [...new Set([...last.reward_summary.guaranteed, ...last.reward_summary.drops].map((r) => r.type))]
  const picked = d.category === 'Gold' ? ['gold'] : types.filter((t) => !SIDE.has(t))
  return picked
    .map((t) => stages.reward_icons[t])
    .filter((r): r is { name: string; icon_url: string } => !!r?.icon_url)
    .slice(0, 3)
}

export default function GodforgeDungeonsPage() {
  const dungeons = readJson<Dungeon[]>('dungeons.json', [])
  const stageFile = readJson<StageFile>('dungeon-stages.json', { dungeons: {} })
  const cards: DungeonCard[] = dungeons.map((d) => ({
    slug: d.slug,
    name: d.name,
    bossName: d.boss.name,
    category: d.category,
    affinity: d.affinity,
    stageCount: d.stage_count,
    imageUrl: d.image_url,
    newInBeta2: d.new_in_beta2 ?? null,
    rewards: headlineRewards(d, stageFile.dungeons[d.slug]),
  }))

  return (
    <main>
      <WorldHero
        world="godforge"
        overline="Dungeon Guides"
        title="Godforge Dungeons"
        sub="Every dungeon boss: its kit, the game's own boss guide, wave compositions and the rewards at every stage."
      />

      <section style={{ padding: '2.5rem 0 3rem' }}>
        <div className="container">
          <a href="/games/godforge/chronos" className="gfd-feature">
            <img src="/godforge/chronos/key-art.webp" alt="" />
            <div>
              <div className="gfd-label" style={{ color: '#f3d77a' }}>Pantheon Boss</div>
              <h2>Chronos</h2>
              <span className="gfd-new">New boss in Beta 2</span>
              <p>The Pantheon boss changes every day: five versions on a five-day cycle. See today&apos;s, the full calendar and every kit.</p>
            </div>
            <span className="gfd-go">Chronos guide →</span>
          </a>

          <DungeonBrowser dungeons={cards} />
        </div>
      </section>
    </main>
  )
}
