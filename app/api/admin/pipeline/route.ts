import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { notProd } from '@/src/lib/adminGuard'

// Runs the game-data pipeline scripts (E:\GameAssets\Exports\_pipeline) and the site sync
// scripts from the local admin panel. Local dev only: the game installs and AssetStudio live
// on the developer's PC, so this is blocked in production by notProd().
//
// Only the jobs listed here can run; the client sends a job id, never a command.

const EXPORTS = process.env.GAME_EXPORTS_DIR || 'E:\\GameAssets\\Exports'
const REPO = process.cwd()

type JobDef = { label: string; group: string; cwd: string; args: string[]; note?: string; report?: string }
const JOBS: Record<string, JobDef> = {
  'dcdl-extract': {
    group: 'DC: Dark Legion', label: 'Extract from game files',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'dcdl', 'update.mjs')],
    note: 'Art export + champions, legacy, game modes, events, the asset library (dcdl\\library) and an update folder (dcdl\\patches\\<date>: report, new art, changed values). ~4–6 min.', report: 'dcdl',
  },
  'dcdl-extract-data': {
    group: 'DC: Dark Legion', label: 'Extract data only (reuse art)',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'dcdl', 'update.mjs'), '--skip-images'],
    note: 'Skips AssetStudio (no new-art check). ~1–2 min.', report: 'dcdl',
  },
  'dcdl-nda-scan': {
    group: 'DC: Dark Legion', label: 'Scan unreleased content [NDA]',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'dcdl', 'scan-nda.mjs'), '--print'],
    note: 'NDA, private: finds champions, legacy, base skins and events in the game files that are not live yet, checks them against the patch notes, and shows the change report below. Results stay in <exports>\\dcdl\\_nda, never in the site. Runs on its own after every extract too.',
  },
  'dcdl-kits-preview': {
    group: 'DC: Dark Legion', label: 'Refresh site kits — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-kits.mjs')],
    note: 'Dry run: lists the champion, legacy and Combat Cycle text that would change.',
  },
  'dcdl-kits-apply': {
    group: 'DC: Dark Legion', label: 'Refresh site kits — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-kits.mjs'), '--write'],
    note: 'Writes heros.json, legacy.json, combat-cycle.json (descriptions only). Commit afterwards.',
  },
  'dcdl-sc-preview': {
    group: 'DC: Dark Legion', label: 'Check Supreme Commander — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-supreme-commander.mjs')],
    note: 'Dry run: compares point values, reward tracks and Maneuvers rewards with the game files; lists what would change.',
  },
  'dcdl-sc-apply': {
    group: 'DC: Dark Legion', label: 'Check Supreme Commander — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-supreme-commander.mjs'), '--write'],
    note: 'Writes the numbers in supreme-commander.json (tips, titles and icons are never touched). Commit afterwards.',
  },
  'dcdl-skins-preview': {
    group: 'DC: Dark Legion', label: 'Update Base Skins — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-base-skins.mjs')],
    note: 'Dry run: lists every released base skin with its bonuses and the official post it shipped in. Skins no post confirms yet are only counted, never named.',
  },
  'dcdl-skins-apply': {
    group: 'DC: Dark Legion', label: 'Update Base Skins — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-base-skins.mjs'), '--write'],
    note: 'Writes base-skins.json and the skin art in public/dcdl/base-skins (your takes in base-skins-notes.json are never touched). Commit afterwards.',
  },
  'dcdl-account-preview': {
    group: 'DC: Dark Legion', label: 'Update Account Profile data — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-account-bonuses.mjs')],
    note: 'Dry run: Global Skills, research, league research, gear, Apokolips, Firepit Afterburners, ships, VIP and room skins from the game files, with counts and any warnings.',
  },
  'dcdl-account-apply': {
    group: 'DC: Dark Legion', label: 'Update Account Profile data — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-dcdl-account-bonuses.mjs'), '--write'],
    note: 'Writes src/dcdl/data/game/account-bonuses.json and the art in public/dcdl/account (the Members-area account editor and the champion Stat Calculators read it). Run after each game update. Commit afterwards.',
  },
  'vh-extract': {
    group: 'Void Hunters', label: 'Extract from game files',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'void-hunters', 'update.mjs')],
    note: 'Names, titles, lore, skill text templates, status effects + art. Play once after an update first. ~4–6 min.', report: 'void-hunters',
  },
  'vh-extract-data': {
    group: 'Void Hunters', label: 'Extract text only (reuse art)',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'void-hunters', 'update.mjs'), '--skip-images'],
    note: 'Skips the art export. ~1 min.', report: 'void-hunters',
  },
  'vh-status-effects-preview': {
    group: 'Void Hunters', label: 'Update status effects — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-vh-status-effects.mjs')],
    note: 'Compares src/vh/data/status-effects.json with the export: renames to the in-game names and the game\'s description text. Writes nothing.',
  },
  'vh-status-effects-apply': {
    group: 'Void Hunters', label: 'Update status effects — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-vh-status-effects.mjs'), '--write'],
    note: 'Writes the names + descriptions into src/vh/data/status-effects.json (ids and icons untouched, nothing added). Commit afterwards.',
  },
  'vh-kits-preview': {
    group: 'Void Hunters', label: 'Update hunter kits — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-vh-kits.mjs')],
    note: 'Compares every site hunter\'s kit with kits.json from the latest memory-snapshot pull (real numbers). Writes nothing.',
  },
  'vh-kits-apply': {
    group: 'Void Hunters', label: 'Update hunter kits — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-vh-kits.mjs'), '--write'],
    note: 'Writes the new kits into src/vh/data/hunters.json and adds a redline of the changes to src/vh/data/kit-history.json (Kit History on each hunter page). Commit afterwards.',
  },
  'vh-fights-save': {
    group: 'Void Hunters', label: 'Save the last fight',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'void-hunters', 'record-fights.mjs'), '--once'],
    note: 'Copies the game\'s log of your most recent battle into _combat\\fights (the game overwrites it each battle). To catch every fight, use Start recording at the top of this tab before playing.',
  },
  'vh-fights-read': {
    group: 'Void Hunters', label: 'Read saved fights',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'void-hunters', 'read-fights.mjs')],
    note: 'Rewrites _combat\\REPORT.md: every status effect with its real numbers, who applied it, and each fighter\'s skills with values. Writes nothing to the site.',
  },
  'inv-extract': {
    group: 'Invokers: Titan Legacy', label: 'Pull from invokers.com',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'invokers', 'update.mjs')],
    note: 'Every Invoker + Titan: kits at all levels, stats, tolerances, official tier ratings, art. ~6–8 min first run, faster after (pages/art cached).', report: 'invokers',
  },
  'inv-site-sync': {
    group: 'Invokers: Titan Legacy', label: 'Update the site from the export',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-invokers.mjs'), '--write'],
    note: 'Rewrites src/inv/data (roster, unit pages, boss tier lists) and public/invokers art. Commit afterwards.',
  },
  'gf-extract': {
    group: 'Godforge', label: 'Extract from game files + godforge.gg',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'godforge', 'update.mjs')],
    note: 'Art export, game config, godforge.gg hero pages, bosses, weapons. ~6–8 min.', report: 'godforge',
  },
  'gf-extract-data': {
    group: 'Godforge', label: 'Extract data only (reuse art)',
    cwd: EXPORTS, args: [path.join(EXPORTS, '_pipeline', 'godforge', 'update.mjs'), '--skip-images'],
    note: 'Skips AssetStudio; still re-reads godforge.gg (cached pages are reused).', report: 'godforge',
  },
  'patch-notes-preview': {
    group: 'Patch notes (Discord)', label: 'Sync patch notes — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-discord-patch-notes.mjs')],
    note: 'Reads new posts from the followed announcement channels in Discord, plus older posts pasted into <exports>\\<game>\\_manual\\patch-notes; writes nothing. Shows counts per game, date range and sample titles.',
  },
  'patch-notes-apply': {
    group: 'Patch notes (Discord)', label: 'Sync patch notes — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-discord-patch-notes.mjs'), '--write'],
    note: 'Saves new official posts to the game_posts archive and new patch notes to patch_notes (live on the site within ~1 min). No commit needed.',
  },
  'gf-site-sync': {
    group: 'Godforge', label: 'Update the hero pages from the export',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-godforge.mjs'), '--write'],
    note: 'Rewrites src/gf/data/game/heroes (kit, stats, ascension/awakening, summary, lore) and ability icons. Commit afterwards.',
  },
  'gf-dungeons-preview': {
    group: 'Godforge', label: 'Update the dungeon pages — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-gf-dungeons.mjs')],
    note: 'Reads the dungeon export (Exports\\godforge\\dungeons, built by the extraction): dungeons, stages, waves, boss and minion kits, drop chances. Writes nothing.',
  },
  'gf-dungeons-apply': {
    group: 'Godforge', label: 'Update the dungeon pages — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-gf-dungeons.mjs'), '--write'],
    note: 'Rewrites src/gf/data/dungeons.json, dungeon-stages.json and the art in public/godforge/dungeons. Never touches dungeon-notes.json (video ids) or the Dungeon Recs. Commit afterwards.',
  },
  'gf-chronos-preview': {
    group: 'Godforge', label: 'Update the Chronos page — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-gf-chronos.mjs')],
    note: 'Reads the Chronos export (Exports\\godforge\\pantheon, built by build-chronos.mjs from a memory snapshot): rotation, the five versions\' kits, Time Seals, rewards. Writes nothing.',
  },
  'gf-chronos-apply': {
    group: 'Godforge', label: 'Update the Chronos page — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-gf-chronos.mjs'), '--write'],
    note: 'Rewrites src/gf/data/chronos.json and the art in public/godforge/chronos. Commit afterwards.',
  },
  'gf-campaign-preview': {
    group: 'Godforge', label: 'Update the campaign page — preview',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-gf-campaign.mjs')],
    note: 'Reads the campaign export (Exports\\godforge\\campaign and campaign-map, built by the extraction): nodes, star requirements, enemies, rewards, map positions. Writes nothing.',
  },
  'gf-campaign-apply': {
    group: 'Godforge', label: 'Update the campaign page — apply',
    cwd: REPO, args: [path.join(REPO, 'scripts', 'sync-gf-campaign.mjs'), '--write'],
    note: 'Rewrites src/gf/data/campaign.json and public/godforge/campaign. Commit afterwards.',
  },
}

type Run = { id: string; job: string; startedAt: number; endedAt?: number; code?: number | null; log: string }
// Module-level so runs survive between requests while the dev server is up.
const g = globalThis as unknown as { __pipelineRuns?: Map<string, Run> }
const runs = (g.__pipelineRuns ??= new Map())

function latestReport(game: string) {
  // DCDL: the newest update folder's REPORT.md (patches\<game date> <label>\).
  const patches = path.join(EXPORTS, game, 'patches')
  if (fs.existsSync(patches)) {
    const latest = fs.readdirSync(patches).filter((d) => fs.existsSync(path.join(patches, d, 'REPORT.md'))).sort().pop()
    if (latest) return { file: `patches\\${latest}\\REPORT.md`, text: fs.readFileSync(path.join(patches, latest, 'REPORT.md'), 'utf8') }
  }
  const dir = path.join(EXPORTS, game, '_review')
  if (!fs.existsSync(dir)) return null
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()
  const latest = files[files.length - 1]
  return latest ? { file: latest, text: fs.readFileSync(path.join(dir, latest), 'utf8') } : null
}

export async function GET(req: NextRequest) {
  const guard = notProd()
  if (guard) return guard
  const id = req.nextUrl.searchParams.get('run')
  if (id) {
    const run = runs.get(id)
    return run ? NextResponse.json(run) : NextResponse.json({ error: 'Unknown run' }, { status: 404 })
  }
  const report = req.nextUrl.searchParams.get('report')
  if (report) return NextResponse.json(latestReport(['godforge', 'void-hunters', 'invokers'].includes(report) ? report : 'dcdl'))
  return NextResponse.json({
    exportsDir: EXPORTS,
    jobs: Object.entries(JOBS).map(([id, j]) => ({ id, group: j.group, label: j.label, note: j.note, report: j.report })),
    runs: [...runs.values()].map(({ log, ...r }) => ({ ...r, logTail: log.slice(-400) })).sort((a, b) => b.startedAt - a.startedAt).slice(0, 10),
  })
}

export async function POST(req: NextRequest) {
  const guard = notProd()
  if (guard) return guard
  const { job } = (await req.json().catch(() => ({}))) as { job?: string }
  const def = job ? JOBS[job] : undefined
  if (!def || !job) return NextResponse.json({ error: 'Unknown job' }, { status: 400 })
  if ([...runs.values()].some((r) => r.job === job && r.endedAt === undefined)) {
    return NextResponse.json({ error: 'That job is already running' }, { status: 409 })
  }
  if (!fs.existsSync(def.args[0])) return NextResponse.json({ error: `Script not found: ${def.args[0]}` }, { status: 404 })

  const id = `${job}-${Date.now()}`
  const run: Run = { id, job, startedAt: Date.now(), log: '' }
  runs.set(id, run)
  const child = spawn(process.execPath, def.args, { cwd: def.cwd, windowsHide: true })
  const append = (chunk: Buffer) => { run.log = (run.log + chunk.toString()).slice(-200_000) }
  child.stdout.on('data', append)
  child.stderr.on('data', append)
  child.on('close', (code) => { run.code = code; run.endedAt = Date.now() })
  child.on('error', (e) => { run.log += `\n${e.message}`; run.code = -1; run.endedAt = Date.now() })
  return NextResponse.json({ id })
}
