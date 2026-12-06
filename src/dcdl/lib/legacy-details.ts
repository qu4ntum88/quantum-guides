import fs from 'fs'
import path from 'path'
import type { LegacyDetails } from '../components/legacy/LegacyDetail'

// Server-only: a legacy piece's game-data details (src/dcdl/data/game/legacy/<id>.json,
// written by scripts/sync-dcdl-kits.mjs). Kept outside public/ so routes that re-render at
// runtime can still read them (see CLAUDE.md, 2026-10-19).
const DIR = path.join(process.cwd(), 'src/dcdl/data/game/legacy')

export function getLegacyDetails(id: string): LegacyDetails | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, `${id}.json`), 'utf8'))
  } catch {
    return null
  }
}

export function getAllLegacyDetails(ids: string[]): Record<string, LegacyDetails> {
  const out: Record<string, LegacyDetails> = {}
  for (const id of ids) {
    const d = getLegacyDetails(id)
    if (d) out[id] = d
  }
  return out
}
