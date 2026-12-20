'use client'

import { useEffect, useState } from 'react'
import { lookupEffect } from '../lib/statusEffects'
import { StatusEffectToken } from './StatusEffectToken'

// Chronos, the Godforge Pantheon boss. Data: src/gf/data/chronos.json (scripts/sync-gf-chronos.mjs).
// The version on the field changes every day at 00:00 UTC on a five-day cycle:
// version = order[floor(UTC ms / 1 day) % order.length]. Worked out from the game config and checked
// against two real fights (Wed 2026-12-09 Wisdom, Thu 2026-12-10 Strength).

type Skill = {
  type: string
  name: string | null
  icon_url: string | null
  description: string | null
  cooldown: number | null
  divinity_cost: number | null
  hits: number | null
}
type Strategy = { name: string | null; description: string | null; icon_url: string | null }
type Version = {
  affinity: string
  art_url: string | null
  background_url: string | null
  guide: string | null
  strategies: Strategy[]
  time_seals: { seal: number; text: string }[]
  skills: Skill[]
}
type Item = { name: string; amount: string }
export type ChronosData = {
  story: string | null
  rotation: { order: string[]; cycle_days: number }
  stats: { atk: number; def: number; spd: number; acc: number; res: number; critRate: number; critDamage: number }
  keeper: { name: string; icon_url: string | null; description: string; epoch_targets: number[] }
  chronos_break: { name: string; description: string; icon_url: string | null }
  time_seal_jewel: { name: string; description: string }
  shared_skills: string[]
  versions: Version[]
  rewards: {
    personal_tiers: { tier: number; damage_needed: number; items: Item[] }[]
    daily: { text: string | null; gates: { members: number; items: Item[] }[] }
    trial_chests: { text: string | null; chests: { chest: number; items: Item[] }[] }
  }
}

const DAY = 86_400_000
const ROMAN = ['I', 'II', 'III', 'IV']
export const AFFINITY_COLOR: Record<string, string> = {
  Strength: '#ef4444', Cunning: '#22c55e', Wisdom: '#3b82f6', Wrath: '#a855f7', Valor: '#f59e0b',
}
const SLOT_ORDER = ['Basic', 'Core', 'Passive', 'Ultimate']

const versionOn = (order: string[], day: number) => order[((day % order.length) + order.length) % order.length]
const short = (n: number) => (n >= 1e6 ? `${n / 1e6}M` : n >= 1e3 ? `${n / 1e3}K` : String(n))

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/g).map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]$/)
        const effect = m ? lookupEffect(m[1]) : null
        return effect ? <StatusEffectToken key={i} effect={effect} /> : <span key={i}>{m ? m[1] : part}</span>
      })}
    </>
  )
}

function AffinityIcon({ affinity, size = 22 }: { affinity: string; size?: number }) {
  return <img src={`/godforge/gf_heroes/affinity/${affinity}.png`} alt="" width={size} height={size} className="chr-aff-icon" />
}

export default function ChronosView({ data }: { data: ChronosData }) {
  const { order } = data.rotation
  const [today, setToday] = useState<number | null>(null)
  const [now, setNow] = useState<number | null>(null)
  const [picked, setPicked] = useState<string | null>(null)

  useEffect(() => {
    const tick = () => { const t = Date.now(); setNow(t); setToday(Math.floor(t / DAY)) }
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [])

  const todays = today != null ? versionOn(order, today) : null
  const shown = picked ?? todays ?? order[0]
  const v = data.versions.find((x) => x.affinity === shown) ?? data.versions[0]
  const color = AFFINITY_COLOR[v.affinity]
  const left = now != null && today != null ? (today + 1) * DAY - now : null
  // local time of the 00:00 UTC reset: browser only (the server doesn't know the visitor's time zone)
  const resetLocal = now != null ? new Date(Date.UTC(2026, 0, 1)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : null

  return (
    <>
      {/* ── Today + calendar ───────────────────────────────────────────────── */}
      <section className="chr-today" style={{ '--chr': todays ? AFFINITY_COLOR[todays] : '#d4af37' } as React.CSSProperties}>
        <div className="chr-today-main">
          <div className="gfd-label">Today&apos;s Chronos</div>
          {todays ? (
            <>
              <h2><AffinityIcon affinity={todays} size={30} /> {todays}</h2>
              <p>
                Changes at 00:00 UTC{resetLocal && <> ({resetLocal} your time)</>}
                {left != null && <> · in {Math.floor(left / 3_600_000)}h {Math.floor((left % 3_600_000) / 60_000)}m</>}.
                The five versions repeat every {order.length} days, so the weekday each one falls on moves every week.
              </p>
            </>
          ) : <h2>…</h2>}
        </div>
        <ol className="chr-cal" aria-label="Next 10 days">
          {today != null && Array.from({ length: 10 }, (_, i) => {
            const day = today + i
            const aff = versionOn(order, day)
            const date = new Date(day * DAY)
            return (
              <li key={day} style={{ '--chr': AFFINITY_COLOR[aff] } as React.CSSProperties} className={i === 0 ? 'is-today' : undefined}>
                <button type="button" onClick={() => setPicked(aff)} aria-pressed={shown === aff}>
                  <span className="chr-cal-day">{i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}</span>
                  <span className="chr-cal-date">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</span>
                  <AffinityIcon affinity={aff} size={26} />
                  <span className="chr-cal-aff">{aff}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </section>

      {/* ── Version tabs ───────────────────────────────────────────────────── */}
      <div className="chr-tabs" role="tablist" aria-label="Chronos versions">
        {order.map((aff) => (
          <button
            key={aff} type="button" role="tab" aria-selected={shown === aff} onClick={() => setPicked(aff)}
            style={{ '--chr': AFFINITY_COLOR[aff] } as React.CSSProperties}
          >
            <AffinityIcon affinity={aff} /> {aff}{aff === todays && <small>today</small>}
          </button>
        ))}
      </div>

      <section className="chr-version" style={{ '--chr': color } as React.CSSProperties} role="tabpanel">
        <div className="chr-banner">
          {(v.art_url || v.background_url) && <img src={(v.art_url || v.background_url)!} alt={`${v.affinity} Chronos`} />}
          <div className="chr-banner-text">
            <div className="gfd-label" style={{ color }}>{v.affinity} version</div>
            <h2>{v.affinity} Chronos</h2>
            {v.guide && <p><Rich text={v.guide} /></p>}
          </div>
        </div>

        {v.strategies.length > 0 && (
          <>
            <div className="gfd-label">Recommended</div>
            <ul className="gfd-strats" style={{ marginBottom: '1.75rem' }}>
              {v.strategies.map((st, i) => (
                <li key={i} className="gfd-strat">
                  {st.icon_url ? <img src={st.icon_url} alt="" width={36} height={36} loading="lazy" /> : <span className="gfd-strat-dot" />}
                  <span><strong>{st.name}</strong>{st.description && <small><Rich text={st.description} /></small>}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="gfd-label">Abilities</div>
        <div className="chr-skills">
          {[...v.skills].sort((a, b) => SLOT_ORDER.indexOf(a.type) - SLOT_ORDER.indexOf(b.type)).map((s) => (
            <article key={s.type} className="chr-skill">
              {s.icon_url && <img src={s.icon_url} alt="" width={64} height={64} loading="lazy" />}
              <div>
                <h3>
                  {s.name} <span className="chr-slot">{s.type}</span>
                  {data.shared_skills.includes(s.type) && <span className="chr-same">same every day</span>}
                </h3>
                <p className="chr-meta">
                  {s.cooldown ? `Cooldown ${s.cooldown} turns` : null}
                  {s.divinity_cost ? `${s.divinity_cost} Divinity` : null}
                </p>
                {s.description && <p className="chr-desc"><Rich text={s.description} /></p>}
              </div>
            </article>
          ))}
        </div>

        <div className="gfd-label" style={{ marginTop: '1.75rem' }}>Time Seals: what Cataclysm does as the seal fills</div>
        <ol className="chr-seals">
          {v.time_seals.map((t) => (
            <li key={t.seal}><span>Time Seal {ROMAN[t.seal - 1]}</span><Rich text={t.text} /></li>
          ))}
        </ol>
      </section>

      {/* ── How the fight works (every version) ────────────────────────────── */}
      <section className="chr-section">
        <h2>How the fight works</h2>
        <div className="chr-keeper">
          {data.keeper.icon_url && <img src={data.keeper.icon_url} alt="" width={64} height={64} />}
          <div>
            <h3>{data.keeper.name} <span className="chr-slot">Passive, every version</span></h3>
            <p className="chr-desc"><Rich text={data.keeper.description} /></p>
          </div>
        </div>

        <div className="chr-two">
          <div>
            <div className="gfd-label">Epoch Targets (damage per epoch)</div>
            <ol className="chr-epochs">
              {data.keeper.epoch_targets.map((n, i) => <li key={i}><span>Epoch {i + 1}</span><strong>{short(n)}</strong></li>)}
            </ol>
          </div>
          <div>
            <div className="chr-note">
              {data.chronos_break.icon_url && <img src={data.chronos_break.icon_url} alt="" width={40} height={40} />}
              <div><strong>{data.chronos_break.name}</strong><p>{data.chronos_break.description}</p></div>
            </div>
            <div className="chr-note">
              <div><strong>{data.time_seal_jewel.name}</strong><p>{data.time_seal_jewel.description} An exclusive weapon jewel.</p></div>
            </div>
            <div className="gfd-label" style={{ marginTop: '1.25rem' }}>Chronos&apos;s stats</div>
            <dl className="gfd-stats">
              {([['HP', 'None*'], ['ATK', data.stats.atk], ['DEF', data.stats.def], ['SPD', data.stats.spd], ['ACC', data.stats.acc],
                ['RES', data.stats.res], ['C.RATE', `${data.stats.critRate}%`], ['C.DMG', `${data.stats.critDamage}%`]] as const).map(([k, val]) => (
                <div key={k}><dt>{k}</dt><dd>{typeof val === 'number' ? val.toLocaleString('en-US') : val}</dd></div>
              ))}
            </dl>
            <p className="w-muted" style={{ fontSize: '0.8rem', marginTop: '0.6rem' }}>* Chronos has no HP, so he can&apos;t be killed. Your damage fills the Time Seal instead (see Keeper of Time above), and your score is the total damage you deal.</p>
          </div>
        </div>
      </section>

      {/* ── Rewards ────────────────────────────────────────────────────────── */}
      <section className="chr-section">
        <h2>Rewards</h2>
        <h3 className="chr-h3">Personal rewards by damage dealt</h3>
        <div className="chr-tiers">
          {data.rewards.personal_tiers.map((t) => (
            <details key={t.tier} className="chr-fold">
              <summary><strong>Tier {t.tier}</strong> <span>{t.damage_needed ? `${short(t.damage_needed)} damage` : 'Any damage'}</span></summary>
              <ItemList items={t.items} />
            </details>
          ))}
        </div>

        <h3 className="chr-h3">Pantheon daily gates</h3>
        {data.rewards.daily.text && <p className="w-muted">{data.rewards.daily.text}</p>}
        <div className="chr-tiers">
          {data.rewards.daily.gates.map((g) => (
            <details key={g.members} className="chr-fold">
              <summary><strong>{g.members} {g.members === 1 ? 'member' : 'members'}</strong> <span>fought today</span></summary>
              <ItemList items={g.items} />
            </details>
          ))}
        </div>

        <h3 className="chr-h3">Pantheon Trial chests</h3>
        {data.rewards.trial_chests.text && <p className="w-muted">{data.rewards.trial_chests.text}</p>}
        <div className="chr-tiers">
          {data.rewards.trial_chests.chests.map((c) => (
            <details key={c.chest} className="chr-fold">
              <summary><strong>Chest {c.chest}</strong></summary>
              <ItemList items={c.items} />
            </details>
          ))}
        </div>
        <p className="w-muted" style={{ fontSize: '0.8rem' }}>A few reward items are left out of these lists until we can name them for certain.</p>
      </section>

      {data.story && (
        <section className="chr-section">
          <h2>Lore</h2>
          <p className="chr-story">{data.story}</p>
        </section>
      )}
    </>
  )
}

function ItemList({ items }: { items: Item[] }) {
  if (!items.length) return <p className="w-muted">No named items.</p>
  return (
    <ul className="chr-items">
      {items.map((it, i) => <li key={i}><span>{it.name}</span><strong>{it.amount}</strong></li>)}
    </ul>
  )
}
