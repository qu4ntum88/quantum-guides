import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { DEFAULT_GUIDE_GAME, toGuideGame, type GuideGame } from '@/src/lib/guide-games'

/**
 * Server-side content read layer for guides, patch notes / game info, and
 * infographics.
 *
 * Reads published content from Supabase (so edits in the on-site editor go live
 * without a redeploy — saves revalidate the site on demand) and FALLS BACK to the
 * existing on-disk files (MDX guides, game-info.json, infographics.json) when
 * the database is unreachable, unconfigured, or a table is still empty (i.e.
 * before the one-time migration has run). That fallback is what keeps the site
 * unchanged until the tables are provisioned and seeded.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** Cache tag on every CMS read; `revalidateSite()` expires it after an admin save. */
export const CMS_TAG = 'cms'

async function fetchTable<T>(table: string, order = 'sort.asc', filter = '', fresh = false): Promise<T[] | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&order=${order}${filter}`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      // `fresh` skips the data cache (the sitemap): a build can otherwise bake in a
      // day-old copy of the table, which is how the Dec 2026 sitemap lost 36 guides.
      ...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: 86400, tags: [CMS_TAG] } }),
    })
    if (!res.ok) return null
    return (await res.json()) as T[]
  } catch {
    return null
  }
}

// ── Types ──────────────────────────────────────────────────────────────────

export type GuideMeta = {
  id: string
  game: GuideGame
  title: string
  description: string
  author: string | null
  pubDate: string | null
  /** Last change to a published guide's text (DB trigger), else null. */
  editedOn: string | null
  coverImage: string | null
  tags: string[]
  /** YouTube id of the video the guide was written from (shown as an embed), else null. */
  videoId: string | null
}

export type GuideFull = GuideMeta & {
  body: string // raw markdown
  eventType: string | null
  eventDates: string | null
  recommendedFor: string | null
  keyRewards: string[]
}

export type GameInfo = {
  latestServer: string
  patchNotes: string
  gameCodes: string[]
}

export type PatchNote = {
  id: string
  title: string
  body: string
  publishedAt: string | null
}

export type Infographic = {
  id: string
  title: string
  description: string
  image: string | null
  builtin: string | null
  credit: string
}

// Row shapes as returned by Supabase (snake_case columns).
type GuideRow = {
  id: string
  game?: string | null
  title: string
  description: string | null
  body: string | null
  author: string | null
  pub_date: string | null
  edited_on?: string | null
  cover_image: string | null
  tags: string[] | null
  video_id?: string | null
  event_type: string | null
  event_dates: string | null
  recommended_for: string | null
  key_rewards: string[] | null
}

type GameInfoRow = {
  latest_server: string | null
  patch_notes: string | null
  game_codes: string[] | null
}

type InfographicRow = {
  id: string
  title: string
  description: string | null
  image: string | null
  builtin: string | null
  credit: string | null
}

// ── Row → domain mappers ─────────────────────────────────────────────────────

function normDate(v: unknown): string | null {
  if (!v) return null
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return String(v).slice(0, 10)
}

const rowToGuideFull = (r: GuideRow): GuideFull => ({
  id: r.id,
  game: toGuideGame(r.game),
  title: r.title,
  description: r.description ?? '',
  author: r.author ?? null,
  pubDate: normDate(r.pub_date),
  editedOn: normDate(r.edited_on),
  coverImage: r.cover_image ?? null,
  tags: r.tags ?? [],
  videoId: r.video_id ?? null,
  body: r.body ?? '',
  eventType: r.event_type ?? null,
  eventDates: r.event_dates ?? null,
  recommendedFor: r.recommended_for ?? null,
  keyRewards: r.key_rewards ?? [],
})

// ── File fallbacks (mirror the pre-CMS behavior) ─────────────────────────────

const guidesDir = path.join(process.cwd(), 'src/dcdl/guides')

function readGuideFiles(): GuideFull[] {
  let files: string[] = []
  try {
    files = fs.readdirSync(guidesDir).filter((f) => f.endsWith('.mdx') || f.endsWith('.md'))
  } catch {
    return []
  }
  return files.map((filename) => {
    const raw = fs.readFileSync(path.join(guidesDir, filename), 'utf8')
    const { data, content } = matter(raw)
    return {
      id: filename.replace(/\.(mdx|md)$/, ''),
      game: DEFAULT_GUIDE_GAME, // the pre-CMS guide files are all DCDL
      title: data.title ? String(data.title) : filename,
      description: data.description ? String(data.description) : '',
      author: data.author ? String(data.author) : null,
      pubDate: normDate(data.pubDate),
      editedOn: null,
      coverImage: data.coverImage ? String(data.coverImage) : null,
      tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
      videoId: null,
      body: content,
      eventType: data.event_type ? String(data.event_type) : null,
      eventDates: data.event_dates ? String(data.event_dates) : null,
      recommendedFor: data.recommended_for ? String(data.recommended_for) : null,
      keyRewards: Array.isArray(data.key_rewards) ? (data.key_rewards as string[]) : [],
    }
  })
}

function readGameInfoFile(): GameInfo {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/dcdl/data/game-info.json'), 'utf8'))
    return {
      latestServer: j.latestServer ?? '',
      patchNotes: j.patchNotes ?? '',
      gameCodes: Array.isArray(j.gameCodes) ? j.gameCodes : [],
    }
  } catch {
    return { latestServer: '', patchNotes: '', gameCodes: [] }
  }
}

function readInfographicsFile(): Infographic[] {
  try {
    const arr = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/dcdl/data/infographics.json'), 'utf8')) as InfographicRow[]
    return arr.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description ?? '',
      image: r.image ?? null,
      builtin: r.builtin ?? null,
      credit: r.credit ?? '',
    }))
  } catch {
    return []
  }
}

// Newest-first by pubDate, nulls last (matches the old guides page sort).
function sortGuides<T extends { pubDate: string | null }>(guides: T[]): T[] {
  return guides.slice().sort((a, b) => {
    if (!a.pubDate && !b.pubDate) return 0
    if (!a.pubDate) return 1
    if (!b.pubDate) return -1
    return b.pubDate.localeCompare(a.pubDate)
  })
}

// ── Public API ───────────────────────────────────────────────────────────────

/** Published guides for one game's section (default DCDL); `'all'` for every game (the sitemap). */
export async function getGuidesFull(game: GuideGame | 'all' = DEFAULT_GUIDE_GAME, fresh = false): Promise<GuideFull[]> {
  // Only approved rows are public. RLS already hides pending editor
  // submissions from the anon key; the explicit filter makes that intent
  // visible at the call site rather than depending on policy alone.
  // The file fallback is decided on the whole table, not per game, so an empty
  // Invokers section stays empty instead of falling back to the DCDL files.
  const rows = await fetchTable<GuideRow>('guides', 'pub_date.desc', '&status=eq.approved', fresh)
  const guides = rows && rows.length > 0 ? rows.map(rowToGuideFull) : readGuideFiles()
  return sortGuides(game === 'all' ? guides : guides.filter((g) => g.game === game))
}

export async function getGuidesList(game: GuideGame | 'all' = DEFAULT_GUIDE_GAME, fresh = false): Promise<GuideMeta[]> {
  const guides = await getGuidesFull(game, fresh)
  return guides.map(({ body: _body, eventType: _e, eventDates: _d, recommendedFor: _r, keyRewards: _k, ...meta }) => meta)
}

export async function getGuide(id: string, game: GuideGame = DEFAULT_GUIDE_GAME): Promise<GuideFull | null> {
  const guides = await getGuidesFull(game)
  return guides.find((g) => g.id === id) ?? null
}

/** One game's server number, codes and (legacy) patch notes. Only DCDL falls back to the old file. */
export async function getGameInfo(game: GuideGame = DEFAULT_GUIDE_GAME): Promise<GameInfo> {
  const rows = await fetchTable<GameInfoRow>('game_info', 'id.asc', `&game=eq.${game}`)
  if (rows && rows.length > 0) {
    const r = rows[0]
    return {
      latestServer: r.latest_server ?? '',
      patchNotes: r.patch_notes ?? '',
      gameCodes: r.game_codes ?? [],
    }
  }
  return game === DEFAULT_GUIDE_GAME ? readGameInfoFile() : { latestServer: '', patchNotes: '', gameCodes: [] }
}

type PatchNoteRow = {
  id: string
  title: string | null
  body: string
  published_at: string | null
  created_at: string | null
}

// Patch notes are a list of dated entries, newest first. The first entry is the
// "current" one shown on the guides hub; the rest are the archive. Falls back to
// a single synthesized entry from game_info/file patch notes before the
// patch_notes table exists or is seeded.
export async function getPatchNotes(game: GuideGame = DEFAULT_GUIDE_GAME): Promise<PatchNote[]> {
  const rows = await fetchTable<PatchNoteRow>('patch_notes', 'published_at.desc.nullslast,created_at.desc', `&game=eq.${game}`)
  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      id: r.id,
      title: r.title ?? '',
      body: r.body,
      publishedAt: normDate(r.published_at),
    }))
  }
  const gi = await getGameInfo(game)
  return gi.patchNotes ? [{ id: 'current', title: 'Patch Notes', body: gi.patchNotes, publishedAt: null }] : []
}

export async function getInfographics(): Promise<Infographic[]> {
  const rows = await fetchTable<InfographicRow>('infographics', 'sort.asc', '&status=eq.approved')
  if (rows && rows.length > 0) {
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description ?? '',
      image: r.image ?? null,
      builtin: r.builtin ?? null,
      credit: r.credit ?? '',
    }))
  }
  return readInfographicsFile()
}
