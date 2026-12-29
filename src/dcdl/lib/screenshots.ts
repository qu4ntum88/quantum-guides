// In-game screenshots (src/dcdl/data/screenshots.json, images in public/dcdl/screenshots/).
// To add one: save a WebP (720px wide, names blurred) under public/dcdl/screenshots/ and list it
// in the JSON. Guide entries are keyed by guide id, then by the id of the heading whose section
// the images follow (the slug in the table of contents). Replaced art needs a new file name,
// because browsers cache /dcdl for a week.
import data from '@/src/dcdl/data/screenshots.json'

export type Shot = { src: string; width: number; height: number; alt: string; caption: string }

const champions = new Set<string>(data.champions)
const guides = data.guides as Record<string, Record<string, Shot[]>>

export const supremeCommanderShots: Shot[] = data.supremeCommander
export const baseSkinShots: Shot[] = data.baseSkins

export function championShot(id: string, name: string): Shot | null {
  if (!champions.has(id)) return null
  return {
    src: `/dcdl/screenshots/champions/${id}.webp`,
    width: 640,
    height: 1157,
    alt: `${name} champion screen in DC: Dark Legion`,
    caption: `${name} on the champion screen, from my account`,
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const figure = (s: Shot) =>
  `<figure><img src="${esc(s.src)}" alt="${esc(s.alt)}" width="${s.width}" height="${s.height}" loading="lazy" /><figcaption>${esc(s.caption)}</figcaption></figure>`

/** Puts a guide's screenshots at the end of the section they belong to. */
export function addGuideShots(guideId: string, html: string): string {
  let out = html
  for (const [heading, shots] of Object.entries(guides[guideId] ?? {})) {
    const start = out.indexOf(` id="${heading}"`)
    if (start < 0) continue // the heading was renamed: leave the images out rather than misplace them
    const next = out.slice(start).search(/<h[23][ >]/)
    const at = next < 0 ? out.length : start + next
    out = `${out.slice(0, at)}<div class="shot-row">${shots.map(figure).join('')}</div>\n${out.slice(at)}`
  }
  return out
}
