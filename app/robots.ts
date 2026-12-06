import type { MetadataRoute } from 'next'
import { PUBLIC_SECTIONS } from '@/src/lib/siteConfig'

const BASE = 'https://www.quantumgameguides.com'

export default function robots(): MetadataRoute.Robots {
  // Keep crawlers out of non-content routes, and out of any hidden game section
  // so bots stop spending crawl budget (and edge requests) on 404s.
  const disallow = ['/api/', '/admin/', '/members']
  if (!PUBLIC_SECTIONS.godforge) disallow.push('/games/godforge')
  if (!PUBLIC_SECTIONS.voidHunters) disallow.push('/games/void-hunters')
  if (!PUBLIC_SECTIONS.invokers) disallow.push('/games/invokers')

  // Site art lives in these public/ folders (no pages do).
  const artFolders = ['/dcdl/', '/godforge/', '/invokers/', '/vh/', '/images/']

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow,
      },
      // Search indexers that send few or no visitors: pages yes, art no. In Nov 2026 images
      // were 87% of OAI-SearchBot's requests, 75% of meta-webindexer's and 71% of
      // Amzn-SearchBot's (~125K CDN requests a month together), while ChatGPT sent 2 page
      // visits and Google ~2,000. PetalBot (Huawei's Petal Search) is mostly pages, so this
      // saves little there, but it keeps the site findable on Petal Search. They can still
      // read, index and cite every page. A crawler with its own group ignores the '*' group,
      // so the shared disallows are repeated here.
      {
        userAgent: ['OAI-SearchBot', 'meta-webindexer', 'Amzn-SearchBot', 'PetalBot'],
        allow: '/',
        disallow: [...disallow, ...artFolders],
      },
      // Bulk AI-training crawlers: they fetch every page and image on repeat and send
      // no visitors back, and each fetch counts against the Vercel plan's requests and
      // transfer (the site was paused on Hobby on 2026-11-07). Search engines and the AI
      // assistants that fetch a page to answer a user's question (OAI-SearchBot,
      // ChatGPT-User, Claude-User, Claude-SearchBot, PerplexityBot) stay allowed above.
      {
        userAgent: [
          'GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Bytespider', 'meta-externalagent',
          'Amazonbot', 'Applebot-Extended', 'Google-Extended', 'cohere-ai', 'Diffbot',
          'omgili', 'Timpibot', 'ImagesiftBot',
        ],
        disallow: '/',
      },
    ],
    // guides have their own live sitemap (see app/guides-sitemap.xml/route.ts)
    sitemap: [`${BASE}/sitemap.xml`, `${BASE}/guides-sitemap.xml`],
    host: BASE,
  }
}
