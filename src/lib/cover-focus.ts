import sharp from 'sharp'

/**
 * Where to crop a guide cover so a short, wide card shows the character's face.
 *
 * Most covers are tall character cutouts (transparent PNG/WebP, often 2–3× taller
 * than wide) shown in a 16:7 frame, so a centred crop lands on the torso or legs.
 * For a cutout we find the top of the head: the first row where the figure is
 * wider than a weapon would be (a raised sword or spear is a thin column above
 * the head), then centre the crop a little below it, on the face. Opaque images
 * (banners, screenshots) get a gentle upper-third crop.
 *
 * Returns a CSS `object-position` value. Results are cached per URL for the life
 * of the server process; any failure falls back to the upper third.
 */

const DEFAULT = '50% 25%'
const cache = new Map<string, Promise<string>>()

// Card frame is 16:7; the big card is 16:8. Aim for the smaller one.
const FRAME = 7 / 16

async function compute(url: string): Promise<string> {
  if (!/^https:\/\//.test(url)) return DEFAULT
  const res = await fetch(url, { next: { revalidate: 86400 } })
  if (!res.ok) return DEFAULT
  const buf = Buffer.from(await res.arrayBuffer())
  const img = sharp(buf)
  const meta = await img.metadata()
  if (!meta.width || !meta.height) return DEFAULT
  const ratio = meta.height / meta.width
  if (ratio <= FRAME + 0.05) return '50% 50%' // already wide: little to crop
  if (!meta.hasAlpha) return DEFAULT

  // Downscale for speed, then read the alpha channel row by row.
  const W = 120
  const H = Math.max(1, Math.round(W * ratio))
  const { data } = await sharp(buf).resize(W, H, { fit: 'fill' }).ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true })
  let headTop = -1
  for (let y = 0; y < H; y++) {
    let opaque = 0
    for (let x = 0; x < W; x++) if (data[y * W + x] > 64) opaque++
    if (opaque >= W * 0.15) { headTop = y; break }
  }
  if (headTop < 0) return DEFAULT

  // Face centre sits about one head below the top of the hair: ~7% of a full-body
  // figure's height, and proportionally more of a shorter, half-body crop.
  const face = Math.min(1, headTop / H + Math.min(0.12, 0.2 / ratio))
  // object-position y% aligns that fraction of the image with the same fraction
  // of the frame; solve for the value that puts `face` in the frame's middle.
  const p = (face * ratio - FRAME / 2) / (ratio - FRAME)
  return `50% ${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`
}

export function coverFocus(url: string | null | undefined): Promise<string> {
  if (!url) return Promise.resolve(DEFAULT)
  let hit = cache.get(url)
  if (!hit) {
    hit = compute(url).catch(() => DEFAULT)
    cache.set(url, hit)
  }
  return hit
}
