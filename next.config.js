// Old numeric Godforge hero-page ids → slugs, for the redirects below. Frozen: nothing rewrites it.
const gfLegacyIds = require('./src/gf/data/legacy-ids.json')
// DCDL legacy pieces no longer have pages of their own (folded 2026-12-05, see
// src/dcdl/lib/legacy-links.ts): a unique piece forwards to its owner's champion page, a
// shared one to the legacy tier list with its pop-up open. Listed one by one so
// /legacy/community-tier keeps working.
const dcdlLegacy = require('./src/dcdl/data/legacy.json')
const dcdlLegacyOwners = require('./src/dcdl/data/legacy-owners.json')
const legacyRedirects = dcdlLegacy.map(({ id }) => ({
  source: `/games/dc-dark-legion/legacy/${id}`,
  destination: dcdlLegacyOwners[id] && id !== '_about'
    ? `/games/dc-dark-legion/heros/${dcdlLegacyOwners[id]}#legacy`
    : `/games/dc-dark-legion/legacy-tier-list?piece=${id}`,
  permanent: true,
}))

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The champion and legacy databases ARE the tier lists (Tier List / Grid toggle), so
  // they live at tier-list URLs. Old addresses forward permanently (308) so links and
  // search rankings carry over; query strings like ?view=grid pass through.
  async redirects() {
    return [
      // Production's vercel.app names forward to the real domain: sign-in (Clerk production)
      // only works on quantumgameguides.com, and Google shouldn't see the site twice. In Nov
      // 2026 ~1,000 page visits a cycle came in on quantum-guides.vercel.app. Per-deployment
      // URLs (quantum-guides-<hash>-…) are left alone so a specific build can still be opened.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'quantum-guides(-qu4ntum88s-projects|-git-main-qu4ntum88s-projects)?\\.vercel\\.app' }],
        destination: 'https://www.quantumgameguides.com/:path*',
        permanent: true,
      },
      { source: '/privacy', destination: '/privacy-policy', permanent: true },
      { source: '/about-us', destination: '/about', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
      { source: '/games', destination: '/games/dc-dark-legion/guides', permanent: true },
      { source: '/games/dc-dark-legion', destination: '/games/dc-dark-legion/champion-tier-list', permanent: true },
      { source: '/games/dc-dark-legion/tier-list', destination: '/games/dc-dark-legion/champion-tier-list', permanent: true },
      { source: '/games/dc-dark-legion/legacy', destination: '/games/dc-dark-legion/legacy-tier-list', permanent: true },
      { source: '/games/dc-dark-legion/guides/cc-devastator', destination: '/games/dc-dark-legion/guides/combat-cycle-guide', permanent: true },
      { source: '/games/dc-dark-legion/guides/cc-merciless', destination: '/games/dc-dark-legion/guides/combat-cycle-guide', permanent: true },
      ...legacyRedirects,
      { source: '/games/invokers', destination: '/games/invokers/guides', permanent: true },
      // Godforge and Void Hunters databases merged into their tier lists (2026-10-16).
      { source: '/games/godforge/heroes', destination: '/games/godforge/hero-tier-list', permanent: true },
      { source: '/games/godforge/tier-list', destination: '/games/godforge/hero-tier-list', permanent: true },
      // Godforge guides live at /games/godforge/guides/<id>; their list is on the hub.
      { source: '/games/godforge/guides', destination: '/games/godforge', permanent: true },
      // The local admin panel became the site-wide one.
      { source: '/admin/dcdl', destination: '/admin', permanent: false },
      { source: '/admin/content', destination: '/admin', permanent: false },
      { source: '/games/void-hunters', destination: '/games/void-hunters/hunter-tier-list', permanent: true },
      ...Object.entries(gfLegacyIds).map(([id, slug]) => ({
        source: `/games/godforge/heroes/${id}`,
        destination: `/games/godforge/heroes/${slug}`,
        permanent: true,
      })),
    ]
  },

  // Let browsers keep site art for a week. Files in public/ are otherwise sent with
  // max-age=0, so a returning visitor re-asks for every portrait on every page view; each
  // of those "not modified" checks counts as a CDN request, and they were 30% of all
  // requests in Nov 2026. Trade-off: if art is replaced under the SAME file name, returning
  // visitors can see the old image for up to 7 days, so give replaced art a new name.
  // (/_next/static already gets a one-year immutable header from Next.)
  async headers() {
    const week = 'public, max-age=604800, stale-while-revalidate=86400'
    return ['dcdl', 'godforge', 'invokers', 'vh', 'images'].map((dir) => ({
      source: `/${dir}/:path*`,
      headers: [{ key: 'Cache-Control', value: week }],
    })).concat(
      ['/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'].map((source) => ({
        source,
        headers: [{ key: 'Cache-Control', value: week }],
      })),
    )
  },

  // Guide share cards render on request (guides can be published after a deploy), so their
  // fonts and logo must ship with the function. Everything else og.tsx reads is build-time only.
  outputFileTracingIncludes: {
    '/games/dc-dark-legion/guides/**': ['src/assets/fonts/**/*', 'src/assets/og/**/*'],
  },

  // Share images (opengraph-image.tsx, /og-default.png) are rendered at build time from
  // files in public/. Because they read public/ with a computed path, the bundler packs
  // the WHOLE folder (~1.3 GB, mostly Godforge art) into each of those functions, and
  // Vercel rejects anything over 250 MB. The files are never read at runtime: the images
  // are prerendered, and public/ is served from the CDN anyway, so leave it out.
  // Keys are globs, so `[id]` would be read as a character class: match with `**` instead.
  outputFileTracingExcludes: {
    '/games/dc-dark-legion/heros/**': ['public/**/*'],
    '/og-default.png': ['public/**/*'],
    '/games/dc-dark-legion/guides/**': ['public/**/*'],
    // The file-writing admin routes save images under public/ with computed paths, so the
    // tracer packs all of it (1.5 GB). They are notProd()-blocked on Vercel anyway, and no
    // live admin route (tiers, content, whoami) reads public/ at runtime.
    '/api/admin/**': ['public/**/*'],
  },
}

module.exports = nextConfig
