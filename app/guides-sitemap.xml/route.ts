import { getGuidesList } from '@/src/dcdl/lib/content-db'
import { guidePath } from '@/src/lib/guide-games'
import { SITE_URL } from '@/src/lib/seo'
import { PUBLIC_SECTIONS } from '@/src/lib/siteConfig'

/**
 * Every published guide, for all four games, read live from the CMS.
 *
 * Guides live here rather than in sitemap.ts because Next caches sitemap.ts as a
 * static file until the next deploy, and a deploy can bake in a day-old cached
 * copy of the guides table: on 2026-12-05 the sitemap listed 25 guides while 69
 * were published, none of the Whale or Skip reviews among them. This route reads
 * the table without the data cache and lets the CDN keep the result for an hour,
 * so a guide approved in the admin shows up here within the hour, at the cost of
 * one small Supabase read per hour. robots.ts lists it next to sitemap.xml.
 */
export const dynamic = 'force-dynamic'

const HIDDEN: Record<string, boolean> = {
  godforge: !PUBLIC_SECTIONS.godforge,
  invokers: !PUBLIC_SECTIONS.invokers,
  voidhunters: !PUBLIC_SECTIONS.voidHunters,
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function GET() {
  const guides = (await getGuidesList('all', true).catch(() => [])).filter((g) => !HIDDEN[g.game])
  const urls = guides.map((g) => {
    // lastmod is the last real change: an edit after publishing, else the publish date
    const lastmod = [g.pubDate, g.editedOn].filter(Boolean).sort().pop()
    return `<url><loc>${esc(SITE_URL + guidePath(g.game, g.id))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
  })
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
