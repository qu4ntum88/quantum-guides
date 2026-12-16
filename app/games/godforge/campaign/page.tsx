import { pageMeta } from '@/src/lib/seo'
import WorldHero from '@/src/qgg/components/WorldHero'
import CampaignAtlas, { type AtlasRealm } from '@/src/gf/components/CampaignAtlas'
import campaign from '@/src/gf/data/campaign.json'
import '../game.css'
import './campaign.css'

export const metadata = pageMeta({
  title: 'Godforge Campaign Map: Every Realm, Node & Star',
  description: 'The Godforge Realm Atlas: all nine campaign maps with star requirements, enemies, rewards, quests, elite stages and which side node opens each dungeon.',
  path: '/games/godforge/campaign',
  // One page for the whole campaign (no page per realm or node), built from our own game-data export
  // (scripts/sync-gf-campaign.mjs). Like the dungeon pages, it stays out of search until Quantum adds
  // his own strategy to it.
  noindex: true,
})

export default function GodforgeCampaignPage() {
  return (
    <main>
      <WorldHero
        world="godforge"
        overline="The Ryven Saga"
        title="Godforge Campaign Atlas"
        sub="Pick a realm, open its map and check any node before you send a team: star requirements, enemies, rewards and what it unlocks."
      />
      <section className="gca-section">
        <div className="container">
          <CampaignAtlas realms={campaign.realms as AtlasRealm[]} />

          <h2 className="gca-h2">How to unlock every dungeon</h2>
          <p className="gca-lead">
            Most dungeons open from a side node off the main path, and some also need a stage cleared in another realm.
            Pick a path to see it on the map.
          </p>
          <div className="gca-tablewrap">
            <table className="gca-table">
              <thead>
                <tr><th scope="col">Dungeon</th><th scope="col">Path</th><th scope="col">Also clear</th><th scope="col">Unlocks</th></tr>
              </thead>
              <tbody>
                {campaign.unlocks.map((u) => (
                  <tr key={u.slug}>
                    <th scope="row"><a href={`/games/godforge/dungeons/${u.slug}`}>{u.name}</a><small>{u.category}</small></th>
                    <td><a href={`#${u.realm}/${u.slug}`}>{u.path.join(' → ')}</a></td>
                    <td>{u.also.join(', ') || 'Nothing else'}</td>
                    <td>{u.from > 1 ? `Stage ${u.from} and up` : 'The dungeon'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  )
}
