'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

// One page for the whole Godforge campaign: the in-game Realm Atlas (an open book: realms on the left,
// the chosen realm on the right), which turns into that realm's map. Node positions are the game's own.
// A realm's data is fetched when it's first opened (public/godforge/campaign/<realm>.json).
// The URL hash remembers the spot: #asgard, #asgard/map, #asgard/<node>.

export type AtlasRealm = {
  slug: string; name: string; coin: string; v: string
  stages: number; elites: number; coves: number; quests: number; adventure: number; heroic: number
  reputation: { rank: string; points: number; tavernSlots: number }[]
  hordeWaves: number; floors: number; tavern: string; trading: string; feats: string[]
}
type Reward = [text: string, chance?: number | null, detail?: string]
/** hero id, level, stars, how many, HP, ATK, DEF, SPD, calculated (past level 60), Exalted boss */
type Enemy = [string, number, number, number, number | null, number | null, number | null, number | null, 0 | 1, 1?]
type Level = {
  name: string; team: number; energy?: number; firstFree?: boolean; needs?: string[]
  opens?: { type: string; name: string; slug?: string }[]
  stars?: { text: string; rewards: Reward[] }[]
  waves: Enemy[][]; loot?: Reward[]; waveLoot?: Reward[][]
  blocks?: { upTo: number; energy: number; needs: string[] | null }[]
}
type Kind = 'stage' | 'boss' | 'elite' | 'cove' | 'horde' | 'quest' | 'feature' | 'adventure' | 'heroic' | 'dungeon' | 'tavern' | 'trading'
type Node = Partial<Level> & {
  kind: Kind; name: string; text?: string; icon?: string; slug?: string; gated?: number; map?: string
  parts?: string[][]; rewards?: Reward[]
  floors?: Level[]; rites?: { name: string; text: string; curse: { name: string; text: string } | null }[]
  slots?: { type: string; name: string; text: string; extra?: string; needs?: string[]; p: number; rewards: Reward[] }[][]
  stock?: { rank: string; offers: { name: string; price: string; limit: number; resets: string; contents: Reward[] }[] }[]
}
type Point = { x: number; y: number }
type MapData = { name?: string; w: number; h: number; spine: ({ id: string } & Point)[]; spurs: ({ id: string; from: string } & Point)[] }
type RealmData = { name: string; coin: string; maps: Record<string, MapData>; nodes: Record<string, Node>; heroes: Record<string, { name: string; img: string | null; affinity: string }> }

const ART = '/godforge/campaign'
const ICON: Record<Kind, string> = {
  stage: 'default', boss: 'boss', elite: 'elite', cove: 'treasure', horde: 'horde', quest: 'quest', feature: 'feature',
  adventure: 'adventure', heroic: 'heroic', dungeon: 'realmdungeon', tavern: 'tavern', trading: 'tradingpost',
}
const KIND_LABEL: Record<Kind, string> = {
  stage: 'Stage', boss: 'Boss stage', elite: 'Elite stage', cove: 'Treasure Cove', horde: 'Horde', quest: 'Quest', feature: 'Unlock',
  adventure: 'Adventure map', heroic: 'Heroic map', dungeon: 'Realm Dungeon', tavern: 'Tavern', trading: 'Trading Post',
}
const iconOf = (n: Node) => n.icon ?? `${ART}/nodes/${ICON[n.kind]}.webp`
const medallion = (slug: string) => `${ART}/realms/${slug}-medallion.webp`
const num = (x: number) => x.toLocaleString('en-US')
const RESETS: Record<string, string> = { DAY: 'a day', WEEK: 'a week', MONTH: 'a month' }
const cache = new Map<string, Promise<RealmData>>()

function loadRealm(r: AtlasRealm) {
  let p = cache.get(r.slug)
  if (!p) {
    p = fetch(`${ART}/${r.slug}.json?v=${r.v}`).then((res) => {
      if (!res.ok) throw new Error(String(res.status))
      return res.json() as Promise<RealmData>
    })
    p.catch(() => cache.delete(r.slug))
    cache.set(r.slug, p)
  }
  return p
}

export default function CampaignAtlas({ realms }: { realms: AtlasRealm[] }) {
  const [slug, setSlug] = useState(realms[0].slug)
  const [view, setView] = useState<'atlas' | 'map'>('atlas')
  const [mapKey, setMapKey] = useState('main')
  const [nodeId, setNodeId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{ slug: string; data: RealmData | null } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const frame = useRef<HTMLDivElement>(null)
  const realm = realms.find((r) => r.slug === slug)!
  const data = loaded?.slug === slug ? loaded.data : undefined

  const go = useCallback((next: { slug: string; view: 'atlas' | 'map'; map?: string; node?: string | null }) => {
    setSlug(next.slug); setView(next.view); setMapKey(next.map ?? 'main'); setNodeId(next.node ?? null)
    const tail = next.view === 'atlas' ? '' : `/${next.node ?? (next.map && next.map !== 'main' ? next.map : 'map')}`
    window.history.replaceState(null, '', `#${next.slug}${tail}`)
  }, [])

  // #asgard/forge-of-brokkr and friends: shared links and the unlock table below the atlas
  useEffect(() => {
    const read = () => {
      const [s, t] = decodeURIComponent(window.location.hash.slice(1)).split('/')
      if (!realms.some((r) => r.slug === s)) return
      const side = t && /^(adventure|heroic)-[a-z]$/.test(t) ? t : null
      setSlug(s); setView(t ? 'map' : 'atlas'); setMapKey(side ?? 'main'); setNodeId(t && t !== 'map' && !side ? t : null)
      if (t) frame.current?.scrollIntoView({ block: 'start' })
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [realms])

  useEffect(() => {
    if (view !== 'map') return
    let on = true
    loadRealm(realm).then((d) => on && setLoaded({ slug: realm.slug, data: d }), () => on && setLoaded({ slug: realm.slug, data: null }))
    return () => { on = false }
  }, [view, realm, attempt])

  // A link can name a node by its dungeon, or name a node on a side map
  const found = useMemo(() => {
    if (!data || !nodeId) return { id: null, map: mapKey }
    const id = data.nodes[nodeId] ? nodeId : Object.keys(data.nodes).find((k) => data.nodes[k].slug === nodeId) ?? null
    if (!id) return { id: null, map: mapKey }
    const on = Object.keys(data.maps).find((k) => data.maps[k].spine.some((p) => p.id === id) || data.maps[k].spurs.some((p) => p.id === id))
    return { id, map: on ?? mapKey }
  }, [data, nodeId, mapKey])

  return (
    <div className="gca" ref={frame}>
      {view === 'atlas' ? (
        <div className="gca-book">
          <div className="gca-page gca-page--list">
            <h2 className="gca-title">Realm Atlas</h2>
            <div className="gca-realms">
              {realms.map((r) => (
                <button key={r.slug} type="button" className="gca-realm" aria-pressed={r.slug === slug} onClick={() => go({ slug: r.slug, view: 'atlas' })}>
                  <img className="gca-realm-art" src={`${ART}/realms/${r.slug}.webp`} alt="" loading="lazy" />
                  <span className="gca-seal"><img src={medallion(r.slug)} alt="" /></span>
                  <span className="gca-realm-text"><strong>{r.name}</strong><small>{r.stages} stages · {r.quests} quests</small></span>
                </button>
              ))}
            </div>
          </div>
          <RealmPage realm={realm} open={(node) => go({ slug, view: 'map', node })} />
        </div>
      ) : (
        <div className="gca-mapview">
          <div className="gca-bar">
            <button type="button" className="gca-btn" onClick={() => go({ slug, view: 'atlas' })}>← Atlas</button>
            <img src={medallion(slug)} alt="" className="gca-bar-flag" />
            <label className="gca-pick">
              <span className="gca-sr">Realm</span>
              <select value={slug} onChange={(e) => go({ slug: e.target.value, view: 'map' })}>
                {realms.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
              </select>
            </label>
            {data && Object.keys(data.maps).length > 1 && (
              <div className="gca-tabs" role="group" aria-label="Map">
                {Object.entries(data.maps).map(([k, m]) => (
                  <button key={k} type="button" aria-pressed={k === found.map} onClick={() => go({ slug, view: 'map', map: k })}>
                    {k === 'main' ? 'Campaign' : m.name!.replace(`${data.name} `, '')}
                  </button>
                ))}
              </div>
            )}
          </div>
          {data === undefined && <p className="gca-state" role="status">Opening the {realm.name} map…</p>}
          {data === null && (
            <p className="gca-state" role="alert">
              The {realm.name} map didn&apos;t load. <button type="button" className="gca-btn" onClick={() => { setLoaded(null); setAttempt((a) => a + 1) }}>Try again</button>
            </p>
          )}
          {data && (
            <RealmMap
              key={`${slug}/${found.map}`}
              data={data} map={data.maps[found.map] ?? data.maps.main} open={found.id}
              onOpen={(id) => go({ slug, view: 'map', map: found.map, node: id })}
              onMap={(map) => go({ slug, view: 'map', map })}
            />
          )}
        </div>
      )}
    </div>
  )
}

// ── Atlas, right-hand page ──────────────────────────────────────────────────────

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

function RealmPage({ realm, open }: { realm: AtlasRealm; open: (node?: string) => void }) {
  const tiles = [
    { id: 'horde', label: 'Horde', sub: `${realm.hordeWaves} waves`, icon: 'horde' },
    { id: 'dungeon', label: 'Dungeon', sub: `${realm.floors} floors`, icon: 'realmdungeon' },
    { id: 'trading', label: 'Trading Post', sub: realm.trading, icon: 'tradingpost' },
    { id: 'tavern', label: 'Tavern', sub: realm.tavern, icon: 'tavern' },
  ]
  const facts = [
    realm.elites && plural(realm.elites, 'elite stage'), realm.coves && plural(realm.coves, 'Treasure Cove'),
    plural(realm.adventure + realm.heroic, 'side map'),
  ].filter(Boolean)
  return (
    <div className="gca-page gca-page--realm">
      <div className="gca-head">
        <img className="gca-head-art" src={`${ART}/realms/${realm.slug}.webp`} alt="" />
        <span className="gca-seal gca-seal--big"><img src={medallion(realm.slug)} alt="" /></span>
        <div>
          <h3 className="gca-title gca-title--realm">{realm.name}</h3>
          <p className="gca-head-sub">{facts.join(' · ')}</p>
        </div>
      </div>
      <div className="gca-tiles">
        {tiles.map((t) => (
          <button key={t.id} type="button" className="gca-tile" onClick={() => open(t.id)}>
            <span><strong>{t.label}</strong><small>{t.sub}</small></span>
            <img src={`${ART}/nodes/${t.icon}.webp`} alt="" />
          </button>
        ))}
      </div>
      <dl className="gca-ranks" aria-label={`${realm.name} reputation`}>
        {realm.reputation.map((r) => (
          <div key={r.rank}><dt>{r.rank}</dt><dd>{r.points ? num(r.points) : 'Start'}</dd></div>
        ))}
      </dl>
      {realm.feats.length > 0 && <p className="gca-feats">Dungeons unlocked here: {realm.feats.join(', ')}</p>}
      <button type="button" className="gca-open" onClick={() => open()}>
        <span>Open the {realm.name} map</span><span>{realm.stages} stages</span>
      </button>
    </div>
  )
}

// ── Map ────────────────────────────────────────────────────────────────────────

/** A smooth road through the stages, as on the game's map. */
function road(points: Point[]) {
  return points.map((p, i) => {
    if (!i) return `M${p.x} ${p.y}`
    const a = points[i - 2] ?? points[i - 1], b = points[i - 1], d = points[i + 1] ?? p
    return `C${b.x + (p.x - a.x) / 6} ${b.y + (p.y - a.y) / 6} ${p.x - (d.x - b.x) / 6} ${p.y - (d.y - b.y) / 6} ${p.x} ${p.y}`
  }).join(' ')
}
function distance(px: number, py: number, a: Point, b: Point) {
  const l = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const t = l ? Math.max(0, Math.min(1, ((px - a.x) * (b.x - a.x) + (py - a.y) * (b.y - a.y)) / l)) : 0
  return Math.hypot(px - a.x - t * (b.x - a.x), py - a.y - t * (b.y - a.y))
}
/** Trees and rocks on the empty ground (same spots every visit). */
function scenery(map: MapData, lines: [Point, Point][]) {
  let seed = map.w * 7 + map.h
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const out: (Point & { h: number; kind: 'tree' | 'rocks' | 'boulder'; o: number })[] = []
  for (let gx = 60; gx < map.w; gx += 150) for (let gy = 110; gy < map.h + 60; gy += 150) {
    const x = gx + rnd() * 120, y = gy + rnd() * 120, r = rnd(), s = rnd(), o = rnd()
    const clear = Math.min(...lines.map(([a, b]) => distance(x, y - 60, a, b)))
    if (clear < 200 || r > 0.62) continue
    const kind = r < 0.5 ? 'tree' : r < 0.57 ? 'rocks' : 'boulder'
    out.push({ x, y, kind, h: (kind === 'tree' ? 230 : 90) * (0.7 + s * 0.6), o: 0.5 + o * 0.3 })
  }
  return out.sort((a, b) => a.y - b.y)
}

const searchText = (n: Node, data: RealmData) => [
  n.name, KIND_LABEL[n.kind], n.text, ...(n.stars ?? []).flatMap((s) => [s.text, ...s.rewards.map((r) => r[0])]),
  ...(n.waves ?? []).flat().map((e) => data.heroes[e[0]]?.name), ...(n.loot ?? n.rewards ?? []).map((r) => r[0]),
  ...(n.opens ?? []).map((o) => o.name), ...(n.parts ?? []).flat(),
].filter(Boolean).join(' ').toLowerCase()

function RealmMap({ data, map, open, onOpen, onMap }: { data: RealmData; map: MapData; open: string | null; onOpen: (id: string | null) => void; onMap: (key: string) => void }) {
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const [hover, setHover] = useState<{ id: string; x: number; y: number; below: boolean } | null>(null)
  const [q, setQ] = useState('')

  const at = useMemo(() => new Map<string, Point>([...map.spine, ...map.spurs].map((p) => [p.id, p])), [map])
  const spurLines = useMemo(() => map.spurs.map((s): [Point, Point] => [at.get(s.from) ?? s, s]), [map, at])
  const decor = useMemo(() => scenery(map, [...map.spine.slice(1).map((p, i): [Point, Point] => [map.spine[i], p]), ...spurLines]), [map, spurLines])
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t.length < 2) return null
    return [...map.spine, ...map.spurs].filter((p) => searchText(data.nodes[p.id], data).includes(t)).map((p) => p.id)
  }, [q, map, data])

  const centre = useCallback((id: string, onlyIfHidden = false) => {
    const el = scroller.current, p = at.get(id)
    if (!el || !p) return
    const x = (p.x / map.w) * el.scrollWidth
    // The open detail panel covers the right side on wide screens (on phones it covers the bottom)
    const panel = el.parentElement!.querySelector<HTMLElement>('.gca-panel')
    const free = panel && panel.offsetWidth < el.clientWidth ? el.clientWidth - panel.offsetWidth : el.clientWidth
    if (onlyIfHidden && x - el.scrollLeft > 45 && x - el.scrollLeft < free - 45) return
    el.scrollLeft = x - free / 2
  }, [at, map.w])
  useEffect(() => { if (open) centre(open, true) }, [open, centre])
  useEffect(() => { if (hits?.length) centre(hits[0]) }, [hits, centre])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onOpen(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpen])

  const show = (id: string, el: HTMLElement) => {
    const b = el.getBoundingClientRect(), f = scroller.current!.parentElement!.getBoundingClientRect()
    const x = Math.max(160, Math.min(f.width - 160, b.left + b.width / 2 - f.left))
    const below = b.top + b.height / 2 - f.top < f.height / 2
    setHover({ id, x, y: below ? b.bottom - f.top + 8 : b.top - f.top - 8, below })
  }
  const pick = (id: string) => {
    setHover(null)
    const n = data.nodes[id]
    if (n.map) onMap(n.map); else onOpen(id)
  }

  return (
    <>
      <div className="gca-find">
        <label><span className="gca-sr">Find on this map</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an enemy, reward or star requirement" />
        </label>
        <span role="status">{hits ? (hits.length ? plural(hits.length, 'node') : 'Nothing on this map matches') : 'Drag to move. Pick a node for its details.'}</span>
      </div>
      <div className="gca-stage">
        <div
          className="gca-scroll" ref={scroller}
          onScroll={() => hover && setHover(null)}
          onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0) drag.current = { x: e.clientX, left: scroller.current!.scrollLeft, moved: false } }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d) return
            if (!e.buttons) { drag.current = null; return }
            if (Math.abs(e.clientX - d.x) > 5) d.moved = true
            if (d.moved) scroller.current!.scrollLeft = d.left - (e.clientX - d.x)
          }}
          onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation() } drag.current = null }}
        >
          <div className="gca-map" style={{ aspectRatio: `${map.w} / ${map.h}` }}>
            <svg viewBox={`0 0 ${map.w} ${map.h}`} aria-hidden="true" focusable="false">
              <path className="gca-ground" d={road(map.spine)} />
              {spurLines.map(([a, b], i) => <path key={i} className="gca-ground gca-ground--spur" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />)}
              {decor.map((d, i) => <image key={i} href={`${ART}/map/${d.kind}.webp`} x={d.x - d.h / 2} y={d.y - d.h} width={d.h} height={d.h} opacity={d.o} preserveAspectRatio="xMidYMax meet" />)}
              <path className="gca-road" d={road(map.spine)} />
              {spurLines.map(([a, b], i) => <path key={i} className="gca-road gca-road--spur" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />)}
            </svg>
            {[...map.spine, ...map.spurs].map((p, i) => {
              const n = data.nodes[p.id]
              const main = i < map.spine.length
              return (
                <button
                  key={p.id} type="button" aria-label={`${n.name}, ${KIND_LABEL[n.kind]}`}
                  className={`gca-node${open === p.id ? ' is-open' : ''}${hits ? (hits.includes(p.id) ? ' is-hit' : ' is-dim') : ''}`}
                  style={{ left: `${(p.x / map.w) * 100}%`, top: `${(p.y / map.h) * 100}%` }}
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !e.buttons) show(p.id, e.currentTarget) }}
                  onPointerLeave={() => setHover(null)}
                  onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show(p.id, e.currentTarget) }}
                  onBlur={() => setHover(null)}
                  onClick={() => pick(p.id)}
                >
                  <img src={iconOf(n)} alt="" draggable={false} />
                  {main && <span>{i + 1}</span>}
                </button>
              )
            })}
          </div>
        </div>
        {hover && <Tip node={data.nodes[hover.id]} data={data} style={{ left: hover.x, top: hover.y }} below={hover.below} />}
        {open && data.nodes[open] && <Details key={open} node={data.nodes[open]} data={data} close={() => onOpen(null)} />}
      </div>
    </>
  )
}

// ── Hover card ─────────────────────────────────────────────────────────────────

function Tip({ node: n, data, style, below }: { node: Node; data: RealmData; style: React.CSSProperties; below: boolean }) {
  const last = n.waves?.[n.waves.length - 1]
  return (
    <div className={`gca-tip${below ? ' is-below' : ''}`} style={style} role="tooltip">
      <small>{KIND_LABEL[n.kind]}</small>
      <strong>{n.name}</strong>
      {n.needs?.length ? <p className="gca-needs">{n.needs.join(' · ')}</p> : null}
      {n.stars && <ol className="gca-starlist">{n.stars.map((s, i) => <li key={i}><Stars n={i + 1} /><span>{s.text}</span></li>)}</ol>}
      {n.parts && <ul>{n.parts.map((p, i) => <li key={i}>{p[0]}</li>)}</ul>}
      {n.kind === 'feature' && <p>{n.gated ? `Opens the last ${n.gated} stages.` : n.text}</p>}
      {last && (
        <div className="gca-faces">
          {last.slice(0, 5).map((e, i) => <Face key={i} e={e} data={data} />)}
          <span>{n.waves!.length > 1 ? `Wave ${n.waves!.length}` : 'Enemies'}</span>
        </div>
      )}
      {n.opens && <p className="gca-opens">Opens {n.opens.map((o) => o.name).join(', ')}</p>}
      {n.floors && <p>{n.floors.length} floors · {n.rites!.length} rites</p>}
      {n.map && <p>Opens its own map of 10 stages.</p>}
    </div>
  )
}
const Stars = ({ n }: { n: number }) => <span className="gca-stars" role="img" aria-label={`Star ${n}`}>{'★'.repeat(n)}</span>
function Face({ e, data }: { e: Enemy; data: RealmData }) {
  const h = data.heroes[e[0]]
  return <span className={`gca-face${e[9] ? ' is-exalted' : ''}`} title={h.name}>{h.img && <img src={h.img} alt={h.name} loading="lazy" />}<b>{e[1]}</b></span>
}

// ── Detail panel ───────────────────────────────────────────────────────────────

function Details({ node: n, data, close }: { node: Node; data: RealmData; close: () => void }) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => { panel.current?.focus({ preventScroll: true }) }, [])
  return (
    <aside className="gca-panel" ref={panel} tabIndex={-1} aria-label={n.name}>
      <header>
        <img src={iconOf(n)} alt="" />
        <div><small>{KIND_LABEL[n.kind]}</small><h3>{n.name}</h3></div>
        <button type="button" className="gca-btn" onClick={close} aria-label="Close details">✕</button>
      </header>
      {n.text && <p className="gca-flavour">{n.text}</p>}
      {n.needs?.length ? <p className="gca-needs">To open it: {n.needs.join(', ')}</p> : null}
      {n.kind === 'feature' && n.gated ? <p>This opens the last {n.gated} stages of the dungeon.</p> : null}
      {n.slug && <a className="gca-btn" href={`/games/godforge/dungeons/${n.slug}`}>{n.name} guide →</a>}
      {n.parts && <section><h4>Steps</h4><ol className="gca-steps">{n.parts.map((p, i) => <li key={i}>{p[0]}{p[1] && <em>{p[1]}</em>}</li>)}</ol></section>}
      {n.rewards && <section><h4>Rewards</h4><Rewards rows={n.rewards} /></section>}
      {n.waves && <LevelBody level={n as Level} data={data} />}
      {n.floors && <Floors node={n} data={data} />}
      {n.slots?.map((pool, i) => (
        <section key={i}>
          <h4>Contract slot {i + 1}</h4>
          {pool.map((c, j) => (
            <details key={j}><summary>{c.name}<small>{[c.type, ...(c.needs ?? [])].join(' · ')}</small></summary>
              <p>{c.text}{c.extra && <em> {c.extra}.</em>}</p><Rewards rows={c.rewards} />
            </details>
          ))}
        </section>
      ))}
      {n.stock?.filter((s) => s.rank !== 'Max').map((s) => (
        <section key={s.rank}>
          <h4>{s.rank} stock</h4>
          {s.offers.map((o, j) => (
            <details key={j}><summary>{o.name}<small>{o.price}{o.limit ? ` · ${o.limit} ${RESETS[o.resets] ?? ''}` : ''}</small></summary><Rewards rows={o.contents} /></details>
          ))}
        </section>
      ))}
    </aside>
  )
}

function LevelBody({ level: l, data }: { level: Level; data: RealmData }) {
  const calculated = l.waves.some((w) => w.some((e) => e[8]))
  return (
    <>
      <p className="gca-meta">
        Team of {l.team}
        {l.energy ? ` · ${l.energy} Energy${l.firstFree ? ', free until you clear it' : ''}` : ''}
        {l.opens ? ` · Opens ${l.opens.map((o) => o.name).join(', ')}` : ''}
      </p>
      {l.stars && (
        <section><h4>{l.stars.length > 1 ? 'Stars' : 'First clear'}</h4>
          {l.stars.map((s, i) => <div key={i} className="gca-star"><p>{l.stars!.length > 1 && <Stars n={i + 1} />}{s.text}</p><Rewards rows={s.rewards} /></div>)}
        </section>
      )}
      {l.blocks && (
        <section><h4>Wave groups</h4>
          <ul className="gca-plain">{l.blocks.map((b, i) => <li key={i}>Up to wave {b.upTo}: {b.energy ? `${b.energy} extra Energy` : 'no extra Energy'}{b.needs ? `. ${b.needs.join(', ')}` : ''}</li>)}</ul>
        </section>
      )}
      {l.loot && <section><h4>Every clear</h4><Rewards rows={l.loot} /></section>}
      <section><h4>Enemies</h4>
        {l.waves.map((w, i) => (
          <details key={i} open={l.waves.length < 4}>
            <summary>{l.waves.length > 1 ? `Wave ${i + 1}` : 'Single wave'}<small>Level {[...new Set(w.map((e) => e[1]))].join(', ')}</small></summary>
            <ul className="gca-enemies">
              {w.map((e, j) => {
                const h = data.heroes[e[0]]
                return (
                  <li key={j}>
                    <Face e={e} data={data} />
                    <div>
                      <a href={`/games/godforge/heroes/${e[0]}`}>{h.name}</a>{e[3] > 1 && <b> ×{e[3]}</b>}{e[9] && <em> Exalted</em>}
                      <small>{h.affinity} · {e[2]}★</small>
                      {e[4] != null && <small>{num(e[4])} HP · {num(e[5]!)} ATK · {num(e[6]!)} DEF · {e[7]} SPD</small>}
                    </div>
                  </li>
                )
              })}
            </ul>
            {l.waveLoot?.[i] && <Rewards rows={l.waveLoot[i]} />}
          </details>
        ))}
        {calculated && <p className="gca-note">Stats above level 60 are our own calculation. Battles only show percentages, so we haven&apos;t confirmed them in game yet.</p>}
      </section>
    </>
  )
}

function Floors({ node: n, data }: { node: Node; data: RealmData }) {
  const [f, setF] = useState(0)
  const floor = n.floors![f]
  return (
    <>
      <div className="gca-tabs" role="group" aria-label="Floor">
        {n.floors!.map((_, i) => <button key={i} type="button" aria-label={`Floor ${i + 1}`} aria-pressed={i === f} onClick={() => setF(i)}>{i + 1}</button>)}
      </div>
      {floor.needs && <p className="gca-needs">Floor {f + 1} needs: {floor.needs.join(', ')}</p>}
      <LevelBody key={f} level={floor} data={data} />
      <section><h4>Rites</h4>
        {n.rites!.map((r) => (
          <details key={r.name}><summary>{r.name}</summary><p>{r.text}</p>{r.curse && <p><strong>{r.curse.name}.</strong> {r.curse.text}</p>}</details>
        ))}
      </section>
    </>
  )
}

function Rewards({ rows }: { rows: Reward[] }) {
  return <ul className="gca-rewards">{rows.map((r, i) => <li key={i}><span>{r[0]}{r[2] && <small>{r[2]}</small>}</span>{r[1] != null && <b>{r[1]}%</b>}</li>)}</ul>
}
