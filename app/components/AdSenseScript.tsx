'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const ADSENSE_CLIENT = 'ca-pub-9177391319752263'
const SCRIPT_ID = 'qgg-adsense-script'

/**
 * Only load AdSense Auto Ads on publisher-content pages (never on login/auth,
 * admin, studio, members, legal/contact pages, 404s, or noindex pages).
 */
function isMonetizablePath(pathname: string | null): boolean {
  if (!pathname) return false
  const p = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')

  // Explicitly excluded utility/auth/admin/legal/noindex paths.
  const blockedPrefixes = [
    '/admin',
    '/studio',
    '/members',
    '/sign-in',
    '/sign-up',
    '/api',
    '/privacy-policy',
    '/terms',
    '/cookies',
    '/disclaimer',
    '/contact',
    '/about',
    '/games/dc-dark-legion/patch-notes',
    '/games/dc-dark-legion/legacy/community-tier',
    '/games/dc-dark-legion/tier-list',
    '/games/dc-dark-legion/infographics',
  ]
  if (blockedPrefixes.some((prefix) => p === prefix || p.startsWith(`${prefix}/`))) return false
  if (p.endsWith('/status-effects')) return false

  return p === '/' || p.startsWith('/games/')
}

export default function AdSenseScript() {
  const pathname = usePathname()

  useEffect(() => {
    if (!isMonetizablePath(pathname)) return
    // Secondary safety net: never run AdSense on any page marked noindex (including 404s).
    const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? ''
    if (/noindex/i.test(robots)) return
    if (document.getElementById(SCRIPT_ID)) return

    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`
    document.head.appendChild(script)
  }, [pathname])

  return null
}
