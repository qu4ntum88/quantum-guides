/**
 * Cookie-consent state, storage, and the Google Consent Mode v2 bridge.
 *
 * One versioned record lives in localStorage so the banner doesn't reappear on
 * every visit. Essential cookies are always on; the two optional categories —
 * analytics (Google Analytics) and advertising (Google AdSense) — mirror the
 * manage-preferences screen and gate those tags via Consent Mode v2.
 *
 * Consent Mode defaults are set to "denied" by an inline script in the root
 * layout BEFORE Google's tags load, so nothing optional runs before a choice is
 * made. Saving a choice pushes an update into window.dataLayer.
 */

export const CONSENT_STORAGE_KEY = 'qgg:cookie-consent-v1'
export const CONSENT_VERSION = 1

export const CONSENT_CHANGE_EVENT = 'qgg:consent-change'
export const OPEN_PREFERENCES_EVENT = 'qgg:open-cookie-preferences'

export type OptionalCategory = 'analytics' | 'advertising' | 'errorTracking'

export type ConsentCategories = {
  essential: true
  analytics: boolean
  advertising: boolean
  errorTracking: boolean
}

export type StoredConsent = {
  version: number
  updatedAt: string
  categories: ConsentCategories
}

export const DENY_OPTIONAL: ConsentCategories = {
  essential: true,
  analytics: false,
  advertising: false,
  errorTracking: false,
}

export const ALLOW_ALL: ConsentCategories = {
  essential: true,
  analytics: true,
  advertising: true,
  errorTracking: true,
}

export const CATEGORY_META: {
  key: OptionalCategory | 'essential'
  label: string
  locked?: boolean
  blurb: string
}[] = [
  {
    key: 'essential',
    label: 'Essential',
    locked: true,
    blurb:
      'Keeps you signed in for community voting and the editor, and remembers this cookie choice. Required for the site to work.',
  },
  {
    key: 'analytics',
    label: 'Analytics',
    blurb:
      'Google Analytics 4 and Microsoft Clarity. Anonymous usage stats and session insights so we can see which guides and pages people actually read.',
  },
  {
    key: 'advertising',
    label: 'Advertising',
    blurb:
      'Google AdSense. Lets Google use cookies to serve and measure ads. With this off, ads run in a non-personalized, cookieless mode.',
  },
  {
    key: 'errorTracking',
    label: 'Error tracking',
    blurb:
      'Sentry. Captures a stack trace when something on the page breaks so we can fix it. No personal information.',
  },
]

function isBrowser(): boolean {
  return typeof window !== 'undefined'
}

export function readConsent(): StoredConsent | null {
  if (!isBrowser()) return null
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredConsent
    if (parsed?.version !== CONSENT_VERSION) return null
    if (!parsed.categories) return null
    return {
      version: CONSENT_VERSION,
      updatedAt: parsed.updatedAt,
      categories: {
        essential: true,
        analytics: Boolean(parsed.categories.analytics),
        advertising: Boolean(parsed.categories.advertising),
        errorTracking: Boolean(parsed.categories.errorTracking),
      },
    }
  } catch {
    return null
  }
}

export function hasStoredConsent(): boolean {
  return readConsent() !== null
}

export function currentCategories(): ConsentCategories {
  return readConsent()?.categories ?? DENY_OPTIONAL
}

export function writeConsent(
  categories: Omit<ConsentCategories, 'essential'>,
): StoredConsent {
  const record: StoredConsent = {
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
    categories: { essential: true, ...categories },
  }

  if (isBrowser()) {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record))
    } catch {
      // Storage can be unavailable (private mode, quota); the choice still
      // applies for this page load via the event + dataLayer push below.
    }
    pushConsentToDataLayer(record.categories)
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: record }))
  }

  return record
}

export function openPreferences(): void {
  if (!isBrowser()) return
  // Where Google's consent message is in charge (EEA, UK, Switzerland), reopen it
  // instead of our own modal, so there is one place to change the choice.
  if (googleCmpApplies && window.googlefc?.callbackQueue) {
    window.googlefc.callbackQueue.push(window.googlefc.showRevocationMessage)
    return
  }
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT))
}

// ── Google's certified consent message (AdSense → Privacy & messaging) ───────
//
// Ads can only serve in the EEA, UK and Switzerland behind a Google-certified CMP,
// so there Google's own "European regulations" message asks for consent (it is
// published from the AdSense account, and adsbygoogle.js loads it). It exposes the
// IAB TCF API, `__tcfapi`, and sets Consent Mode signals itself. Our banner steps
// aside whenever that API reports `gdprApplies`, so a visitor never sees two
// banners; everywhere else our banner runs as before. If the message has not been
// published, `__tcfapi` never appears and our banner shows after the wait.

type TcfCallback = (data: { gdprApplies?: boolean; eventStatus?: string; listenerId?: number } | null, success: boolean) => void

declare global {
  interface Window {
    dataLayer?: unknown[]
    __tcfapi?: (command: string, version: number, callback: TcfCallback, parameter?: unknown) => void
    googlefc?: { callbackQueue?: unknown[]; showRevocationMessage?: () => void }
  }
}

let googleCmpApplies = false

/** Resolves true when Google's consent message is in charge for this visitor. */
export function detectGoogleCmp(timeoutMs = 3000): Promise<boolean> {
  if (!isBrowser()) return Promise.resolve(false)
  return new Promise((resolve) => {
    let done = false
    const finish = (applies: boolean) => {
      if (done) return
      done = true
      clearInterval(poll)
      clearTimeout(timer)
      googleCmpApplies = applies
      if (applies) {
        // A choice made earlier in our own banner must not override Google's
        // signals on later visits (the head script re-applies it on every load).
        try { window.localStorage.removeItem(CONSENT_STORAGE_KEY) } catch {}
      }
      resolve(applies)
    }
    const listen = () => {
      if (!window.__tcfapi) return false
      window.__tcfapi('addEventListener', 2, (data, success) => {
        if (!success || !data || typeof data.gdprApplies !== 'boolean') return
        if (data.listenerId != null) window.__tcfapi?.('removeEventListener', 2, () => {}, data.listenerId)
        finish(data.gdprApplies)
      })
      return true
    }
    const poll = setInterval(() => { if (listen()) clearInterval(poll) }, 200)
    const timer = setTimeout(() => finish(false), timeoutMs)
    if (listen()) clearInterval(poll)
  })
}

export function pushConsentToDataLayer(categories: ConsentCategories): void {
  if (!isBrowser()) return
  window.dataLayer = window.dataLayer || []

  const signal = (allowed: boolean) => (allowed ? 'granted' : 'denied')

  // gtag() must push the raw `arguments` object (not a plain array) for Consent
  // Mode to parse it, so this stays a classic function expression.
  const gtag = function () {
    window.dataLayer!.push(arguments)
  } as (...args: unknown[]) => void

  gtag('consent', 'update', {
    analytics_storage: signal(categories.analytics),
    ad_storage: signal(categories.advertising),
    ad_user_data: signal(categories.advertising),
    ad_personalization: signal(categories.advertising),
  })

  // Error tracking (Sentry) isn't a Google Consent Mode signal, so a GTM tag
  // triggers on this custom event + flag instead.
  window.dataLayer.push({
    event: 'consent_update',
    consent_analytics: categories.analytics,
    consent_advertising: categories.advertising,
    consent_error_tracking: categories.errorTracking,
  })
}
