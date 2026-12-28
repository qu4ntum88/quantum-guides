import Link from 'next/link'
import '../legal.css'
import { pageMeta } from '@/src/lib/seo'
import { CONTACT_EMAIL, BUSINESS_EMAIL, DISCORD_URL, DISCORD_HANDLE } from '@/src/lib/contact'
import { PUBLIC_SECTIONS } from '@/src/lib/siteConfig'

export const metadata = pageMeta({
  title: 'Contact',
  description:
    'How to reach Quantum Game Guides: corrections, questions and privacy requests, business and sponsorship inquiries, and the community Discord.',
  path: '/contact',
})

export default function Contact() {
  return (
    <main>
      <section className="legal-hero">
        <div className="container">
          <h1>Contact</h1>
        </div>
      </section>

      <section className="legal-body">
        <div className="container">
          <div className="legal-content">
            <p>
              Quantum Game Guides is an independent guide site for{' '}
              {(PUBLIC_SECTIONS.godforge || PUBLIC_SECTIONS.invokers || PUBLIC_SECTIONS.voidHunters)
                ? 'DC: Dark Legion, Godforge, Invokers: Titan Legacy and Void Hunters'
                : 'DC: Dark Legion'}, run by the content creator Quantum. These are the ways to reach the site.
            </p>

            <h2>Corrections, questions and privacy requests</h2>
            <p>
              Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
            <ul>
              <li>
                <strong>Something wrong on the site?</strong> Tell us the page and what is incorrect. Corrections are
                made on the page itself; a guide that changes after it is published shows an &ldquo;Updated&rdquo; date
                under its title.
              </li>
              <li>
                <strong>Privacy requests</strong> (a copy of your data, a correction, or deleting your account and votes):
                send the request from the email address on your account. See the <Link href="/privacy-policy" prefetch={false}>Privacy Policy</Link> for
                what we hold.
              </li>
              <li>
                <strong>Questions about a guide or tier list</strong> are welcome here too.
              </li>
            </ul>

            <h2>Business inquiries</h2>
            <p>
              For partnership programs, affiliate programs, integrated advertising and dedicated videos, email{' '}
              <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>. Sponsored content is always labelled as
              sponsored, and no developer or publisher pays for coverage or tier placements.
            </p>

            <h2>Community</h2>
            <p>
              For quick questions, team help and discussion with other players, join the{' '}
              <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Quantum Discord</a> or message{' '}
              <strong>{DISCORD_HANDLE}</strong> there. Videos are on{' '}
              <a href="https://www.youtube.com/@Quantumx86" target="_blank" rel="noopener noreferrer">YouTube</a> and
              updates on <a href="https://x.com/Quantumx86" target="_blank" rel="noopener noreferrer">X</a>.
            </p>

            <h2>Response time</h2>
            <p>Emails are usually answered within a few days. Corrections are prioritised.</p>

            <h2>What we can&apos;t help with</h2>
            <p>
              Quantum Game Guides is a fan site and is not connected to any game&apos;s developer or publisher. We
              can&apos;t access game accounts, purchases, refunds or bans. For those, contact the game&apos;s own support
              from inside the game. More on this in the <Link href="/disclaimer" prefetch={false}>Disclaimer</Link>.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
