import { revalidatePath, revalidateTag } from 'next/cache'
import { CMS_TAG } from '@/src/dcdl/lib/content-db'

/**
 * Rebuild every page on its next visit. Called by the LIVE admin routes after a
 * successful write (guides, patch notes, codes, infographics, moderation, tier lists,
 * history), so a save shows on the site straight away.
 *
 * Pages themselves only refresh once a day (`revalidate = 86400`). They used to
 * refresh every 60 s, which kept Vercel rebuilding 300–800 KB pages whenever a
 * crawler or a link prefetch came by: 617K ISR writes in a month, and part of why
 * the site was paused on Hobby (2026-11-07). Admin saves are rare, so throwing the
 * whole cache away on each one costs far less than a timer.
 *
 * Data written outside these routes (e.g. the local patch-notes sync script writing
 * straight to Supabase) shows within a day, or on the next deploy.
 */
export function revalidateSite() {
  // expire the cached CMS reads too: a page rebuilt from a day-old copy of the
  // guides table would otherwise still miss the change
  revalidateTag(CMS_TAG, { expire: 0 })
  revalidatePath('/', 'layout')
  // sitemap.ts is a static route handler, outside the layout, so it needs its own call
  revalidatePath('/sitemap.xml')
}
