// "Beta 2 changes" tab on a dungeon page: what changed on the boss, its minions and its stages since Beta 1.
// Data: scripts/sync-gf-dungeons.mjs (dungeons.json → changes). New dungeons have none and show a badge instead.

export type NewInBeta2 = { boss: 'new' | 'returning' }

type Line = { text: string } | { label: string; from: number | string; to: number | string; unit?: string }
type StageSide = { level: number; stars: number; energy: number | null; hpBonusPct: number; spd: number; fth: number }

export type DungeonChangesData = {
  note: string | null
  stage_count: { from: number; to: number }
  characters: {
    name: string
    stats: { label: string; from: number; to: number }[]
    abilities: { name: string | null; slot: string; lines: Line[] }[]
    // first stage each stronger version of a passive starts at
    steps: { abilities: (string | null)[]; from: (number | null)[]; to: (number | null)[] }[]
  }[]
  stages: { stage: number; beta1: StageSide | null; beta2: StageSide }[]
}

export const newBadgeText = (n: NewInBeta2) => (n.boss === 'new' ? 'New boss in Beta 2' : 'New dungeon in Beta 2')

const fmt = (v: number | string) => (typeof v === 'number' ? v.toLocaleString('en-US') : v)
const joinAnd = (xs: (string | number)[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const stageList = (xs: (number | null)[]) => joinAnd(xs.filter((x): x is number => x != null))

function FromTo({ from, to, unit }: { from: number | string; to: number | string; unit?: string }) {
  return (
    <span className="gfd-chg">
      <s>{fmt(from)}</s><span aria-hidden="true"> → </span><span className="gfd-sr"> to </span><b>{fmt(to)}</b>{unit ? ` ${unit}` : ''}
    </span>
  )
}

// the extra stats the game gave the boss on single stages, the largest value of each version
const maxOf = (stages: DungeonChangesData['stages'], side: 'beta1' | 'beta2', key: 'spd' | 'fth' | 'hpBonusPct') =>
  Math.max(0, ...stages.map((s) => s[side]?.[key] ?? 0))

export default function DungeonChanges({ changes }: { changes: DungeonChangesData }) {
  const { stages, characters } = changes
  const spd = maxOf(stages, 'beta1', 'spd'), fth = maxOf(stages, 'beta1', 'fth'), hp = maxOf(stages, 'beta2', 'hpBonusPct')
  const bonuses = [spd ? `+${spd} SPD` : null, fth ? `+${fth} FTH` : null].filter((x): x is string => !!x)

  return (
    <div style={{ maxWidth: '860px' }}>
      <p className="gfd-chg-intro">Everything that changed here between the first Beta and Beta 2. Stats are the base values, before stage level and stars.</p>
      {changes.note && <p className="gfd-chg-intro">{changes.note}</p>}

      {characters.map((c) => (
        <section key={c.name} className="gfd-chg-card">
          <h2>{c.name}</h2>
          {c.stats.length > 0 && (
            <dl className="gfd-stats">
              {c.stats.map((s) => <div key={s.label}><dt>{s.label}</dt><dd><FromTo from={s.from} to={s.to} /></dd></div>)}
            </dl>
          )}
          {(c.abilities.length > 0 || c.steps.length > 0) && (
            <ul className="gfd-chg-list">
              {c.abilities.map((a) => (
                <li key={`${a.slot}-${a.name}`}>
                  <strong>{a.name}</strong> <small>{a.slot}</small>
                  <ul>
                    {a.lines.map((l, i) => <li key={i}>{'text' in l ? l.text : <>{l.label}: <FromTo from={l.from} to={l.to} unit={l.unit} /></>}</li>)}
                  </ul>
                </li>
              ))}
              {c.steps.map((s) => (
                <li key={s.abilities.join()}>
                  <strong>{joinAnd(s.abilities.filter((x): x is string => !!x))}</strong> <small>Scaling</small>
                  <ul><li>Grows stronger from stages {stageList(s.to)} (was {stageList(s.from)}).</li></ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="gfd-chg-card">
        <h2>Stages</h2>
        <ul className="gfd-chg-list">
          <li>Stage count: <FromTo from={changes.stage_count.from} to={changes.stage_count.to} /></li>
          <li>The same stage number is now a much lower-level fight. The climb is spread over more stages.</li>
          {bonuses.length > 0 && <li>Beta 1 gave the boss up to {joinAnd(bonuses)} extra on later stages. Beta 2 doesn&apos;t.</li>}
          {hp > 0 && <li>The boss now has bonus HP on later stages, up to +{hp}%.</li>}
        </ul>
        <div className="gfd-chg-scroll">
          <table className="gfd-chg-table">
            <thead><tr><th scope="col">Stage</th><th scope="col">Boss in Beta 1</th><th scope="col">Boss in Beta 2</th><th scope="col">Energy</th></tr></thead>
            <tbody>
              {stages.map((s) => (
                <tr key={s.stage}>
                  <th scope="row">{s.stage}</th>
                  <td>{s.beta1 ? `Lv. ${s.beta1.level} · ${s.beta1.stars}★` : 'New stage'}</td>
                  <td>Lv. {s.beta2.level} · {s.beta2.stars}★{s.beta2.hpBonusPct ? ` · +${s.beta2.hpBonusPct}% HP` : ''}</td>
                  <td>{s.beta1 && s.beta1.energy !== s.beta2.energy ? <FromTo from={s.beta1.energy ?? '?'} to={s.beta2.energy ?? '?'} /> : s.beta2.energy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
