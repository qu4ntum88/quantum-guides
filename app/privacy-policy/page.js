import Link from 'next/link'
import '../legal.css'
import { pageMeta } from '@/src/lib/seo'
import { CONTACT_EMAIL, DISCORD_URL } from '@/src/lib/contact'

export const metadata = pageMeta({
  title: 'Privacy Policy',
  description:
    'What Quantum Game Guides collects, which services process it, how ads and analytics use cookies, and how to access or delete your data.',
  path: '/privacy-policy',
})

const ext = { target: '_blank', rel: 'noopener noreferrer' }

export default function PrivacyPolicy() {
  return (
    <main>
      <section className="legal-hero">
        <div className="container">
          <h1>Privacy Policy</h1>
        </div>
      </section>

      <section className="legal-body">
        <div className="container">
          <div className="legal-content">
            <p className="legal-updated">Last updated: December 5, 2026</p>

            <p>
              Quantum Game Guides (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) is operated by an independent
              publisher under the Quantum name and runs quantumgameguides.com. This policy explains what information we
              collect, why, who processes it, and the choices and rights you have. For any privacy request, email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> (see <Link href="/contact" prefetch={false}>Contact</Link>).
            </p>

            <h2>Information We Collect</h2>

            <h3>If you create an account</h3>
            <p>
              Accounts are optional. You only need one for community voting, the Members area and the Creator Program.
              Sign-in is handled by <strong>Clerk</strong>, which collects your email address and username (and, if you sign
              in with another service, the basic profile details that service shares, such as a display name or avatar).
            </p>
            <ul>
              <li><strong>Tier votes</strong> are stored with your account&apos;s user ID. Only the combined totals are shown publicly; individual votes are never published.</li>
              <li><strong>Game account details you enter</strong> in the Members area (for example research levels or gear for the DC: Dark Legion stat calculator) are saved to your account so they follow you between devices.</li>
              <li><strong>Creator Program</strong>: if you apply, we keep your application (your email, the creator name you choose and what you tell us about your channel). Tier lists you publish show your creator name publicly.</li>
            </ul>

            <h3>When you browse</h3>
            <ul>
              <li><strong>Analytics</strong> (only if you allow analytics cookies): <strong>Google Analytics</strong> records pages viewed, time on page, device type and approximate region; <strong>Microsoft Clarity</strong> records how pages are used, including session replays and heatmaps of clicks and scrolling, with text you type masked.</li>
              <li><strong>Advertising</strong> (see below): cookie identifiers and ad interactions processed by Google AdSense.</li>
              <li><strong>Error reports</strong>: when something on a page breaks, <strong>Sentry</strong> receives a technical report (the error, the page, your browser and device type).</li>
              <li><strong>Server logs</strong>: our host, <strong>Vercel</strong>, logs requests (including IP address, browser and the page requested) to deliver the site and protect it from abuse.</li>
              <li><strong>Settings stored on your device</strong>: your cookie choices and tool preferences (for example the base skins you ticked, Battle for Gotham planner layouts and list/grid view) are kept in your browser&apos;s local storage and are not sent to us unless you are signed in and they belong to your account.</li>
            </ul>

            <h3>When you contact us</h3>
            <p>If you email us, we keep the email and our reply for as long as needed to deal with it.</p>

            <h2>How We Use Your Information</h2>
            <ul>
              <li>To run the site and its features, including accounts, voting and saved tool settings</li>
              <li>To show combined community tier results</li>
              <li>To understand which pages are read and improve them (analytics, with your consent)</li>
              <li>To show advertising that pays for the site (personalised only with your consent)</li>
              <li>To find and fix errors and keep the site secure</li>
              <li>To answer messages and requests you send us</li>
            </ul>
            <p>We do not sell your personal information, and we do not rent or trade it.</p>

            <h2>Advertising</h2>
            <p>
              We show ads through <strong>Google AdSense</strong>. Third-party vendors, including Google, use cookies to
              serve ads based on your prior visits to this website and other websites. Google&apos;s use of advertising
              cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites
              on the internet. You can opt out of personalised advertising at{' '}
              <a href="https://adssettings.google.com" {...ext}>Google Ad Settings</a>, or opt out of some third-party
              vendors&apos; use of cookies for personalised advertising at{' '}
              <a href="https://www.aboutads.info/choices" {...ext}>aboutads.info</a>. See also{' '}
              <a href="https://policies.google.com/technologies/partner-sites" {...ext}>how Google uses information from sites that use its services</a>.
            </p>
            <p>
              Ad and analytics cookies are off until you allow them. Visitors in the European Economic Area, the UK and
              Switzerland are asked through Google&apos;s consent message; everyone else through our own banner. You can
              change your choice at any time with <strong>Cookie Preferences</strong> in the footer. The full list of cookies
              is in our <Link href="/cookies" prefetch={false}>Cookie Policy</Link>.
            </p>

            <h2>Third-Party Services</h2>
            <p>These services process data for us, each under its own privacy policy:</p>
            <ul>
              <li><strong>Clerk</strong> (accounts and sign-in) — <a href="https://clerk.com/legal/privacy" {...ext}>Privacy Policy</a></li>
              <li><strong>Supabase</strong> (database for votes, saved settings and site content) — <a href="https://supabase.com/privacy" {...ext}>Privacy Policy</a></li>
              <li><strong>Vercel</strong> (hosting) — <a href="https://vercel.com/legal/privacy-policy" {...ext}>Privacy Policy</a></li>
              <li><strong>Google Tag Manager</strong>, <strong>Google Analytics</strong> and <strong>Google AdSense</strong> — <a href="https://policies.google.com/privacy" {...ext}>Google Privacy Policy</a></li>
              <li><strong>Microsoft Clarity</strong> (analytics, session replays and heatmaps) — <a href="https://privacy.microsoft.com/privacystatement" {...ext}>Microsoft Privacy Statement</a></li>
              <li><strong>Sentry</strong> (error tracking) — <a href="https://sentry.io/privacy/" {...ext}>Privacy Policy</a></li>
              <li><strong>YouTube</strong> (embedded videos on some pages) — <a href="https://policies.google.com/privacy" {...ext}>Google Privacy Policy</a></li>
            </ul>

            <h2>How Long We Keep Data</h2>
            <ul>
              <li>Account details, votes and saved settings: while your account exists. Deleted within 30 days of a deletion request.</li>
              <li>Creator Program applications: until the application is decided, then kept only as a record of the role granted.</li>
              <li>Analytics, advertising, error and server-log data: for the retention period set in each service, after which the service deletes or anonymises it.</li>
              <li>Emails: as long as needed to deal with your message.</li>
            </ul>

            <h2>Deleting Your Account</h2>
            <p>
              Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the address on your account and ask for
              it to be deleted. We delete your Clerk account, your votes, your saved settings and any creator tier lists
              you own. Settings kept only in your browser can be cleared by clearing this site&apos;s data in your browser.
            </p>

            <h2>Your Rights in the EEA, UK and Switzerland</h2>
            <p>
              We rely on your <strong>consent</strong> for analytics and advertising cookies, on <strong>performing our
              service to you</strong> for your account, votes and saved settings, and on our <strong>legitimate
              interest</strong> for security, error tracking and server logs. You have the right to access your data,
              correct it, delete it, restrict or object to its use, receive a copy in a portable form, and withdraw consent
              at any time (withdrawing does not affect use before it). To make a request, email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>; we answer within one month. You can also complain
              to your local data protection authority.
            </p>

            <h2>Your Rights in US States (including California)</h2>
            <p>
              In the past 12 months we have collected identifiers (email, username, IP address, cookie IDs), internet
              activity (pages viewed and how they are used) and approximate location, for the purposes listed above. We do
              not sell personal information for money. Showing personalised ads through Google AdSense may count as
              &ldquo;sharing&rdquo; or &ldquo;targeted advertising&rdquo; under some state laws; you can opt out by turning off
              advertising cookies in <strong>Cookie Preferences</strong>, through Google&apos;s US states privacy message
              where it is shown, or by using a browser that sends a Global Privacy Control signal. You may also ask to know,
              correct or delete the personal information we hold, and we will not treat you differently for doing so.
            </p>

            <h2>Children&apos;s Privacy</h2>
            <p>
              This site is not aimed at children under 13, and we do not knowingly collect personal information from them.
              Accounts require you to be at least 13 (16 where local law requires). If you believe a child has given us
              personal information, email us and we will delete it.
            </p>

            <h2>Changes to This Policy</h2>
            <p>
              We may update this policy from time to time. The &ldquo;Last updated&rdquo; date at the top shows the latest
              revision. Material changes will also be noted on this page.
            </p>

            <h2>Contact</h2>
            <p>
              Privacy questions and requests: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. For general
              questions you can also reach us on <a href={DISCORD_URL} {...ext}>Discord</a>.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
