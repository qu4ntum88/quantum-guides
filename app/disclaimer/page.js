import Link from 'next/link'
import '../legal.css'
import { pageMeta } from '@/src/lib/seo'
import { CONTACT_EMAIL, BUSINESS_EMAIL, DISCORD_URL } from '@/src/lib/contact'
import { PUBLIC_SECTIONS } from '@/src/lib/siteConfig'

export const metadata = pageMeta({
  title: 'Disclaimer',
  description: 'Quantum Game Guides is an independent fan site, not affiliated with the developers or publishers of the games it covers. How tier lists, ads and sponsorships work.',
  path: '/disclaimer',
})

export default function Disclaimer() {
  return (
    <main>
      <section className="legal-hero">
        <div className="container">
          <h1>Disclaimer</h1>
        </div>
      </section>

      <section className="legal-body">
        <div className="container">
          <div className="legal-content">
            <p className="legal-updated">Last updated: December 5, 2026</p>

            <h2>Fan Site — No Affiliation</h2>
            <p>
              Quantum Game Guides is an independent fan site created by and for players of mobile and hero collector RPGs. We are not affiliated with, endorsed by, sponsored by, or officially connected to any of the game developers or publishers whose games are covered on this site, including:
            </p>
            <ul>
              <li><strong>DC: Dark Legion</strong> — FunPlus International AG, DC Comics, Warner Bros. Discovery, and any associated developers or publishers</li>
              {PUBLIC_SECTIONS.godforge && <li><strong>Godforge</strong> — Fateless Ltd. and any associated developers or publishers</li>}
              {PUBLIC_SECTIONS.invokers && <li><strong>Invokers: Titan Legacy</strong> — HitZone Games and any associated developers or publishers</li>}
              {PUBLIC_SECTIONS.voidHunters && <li><strong>Void Hunters</strong> — Artifex Mundi and any associated developers or publishers</li>}
            </ul>
            <p>
              All game names, logos, characters, artwork, and trademarks featured on this site are the property of their respective owners. Their use here is for fan, commentary, and informational purposes and does not imply any ownership or endorsement.
            </p>

            <h2>Content Accuracy</h2>
            <p>
              We strive to keep all game data, champion information, and guides accurate and up to date. However, mobile games are updated frequently — balance changes, new content, and mechanic revisions can render information outdated. We make no guarantee that any guide, tier rating, or database entry reflects the current state of the game.
            </p>
            <p>
              Always cross-reference important decisions with current in-game data and official sources.
            </p>

            <h2>Tier Lists</h2>
            <p>
              The main tier lists on this site are Quantum&apos;s own rankings (the DC: Dark Legion legacy list is ranked jointly with Tyvokka). Community vote results are shown separately, as the combined votes of registered users, and creator tier lists are the opinion of the creator named on them.{PUBLIC_SECTIONS.invokers ? ' The Invokers per-boss rankings are the game’s official lists, shown as published.' : ''} All of them reflect a point in time and are opinion, not professional advice: they shift as the meta evolves and new content is released.
            </p>

            <h2>Advertising Disclosure</h2>
            <p>
              This site displays advertising through Google AdSense. Advertising revenue helps support the operation of this site. The presence of ads does not influence our content, tier ratings, or game coverage decisions. We receive no direct compensation from game developers for coverage, and no one can pay for a tier placement.
            </p>
            <p>
              Quantum takes part in content creator programs run by some of the games covered here, which can include early access to information under a non-disclosure agreement. This site only covers content that has been released or publicly announced. Any sponsored content, in videos or on this site, is labelled as sponsored. Business inquiries go to <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>.
            </p>
            <p>
              Links to external resources (official game sites, databases, Discord servers) are provided as a convenience to visitors and do not represent a paid or sponsored relationship unless explicitly stated.
            </p>

            <h2>External Links</h2>
            <p>
              Links to third-party websites are provided for reference only. We are not responsible for the content, accuracy, or privacy practices of any external site.
            </p>

            <h2>Contact</h2>
            <p>
              For corrections, questions or concerns, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or see the <Link href="/contact" prefetch={false}>Contact</Link> page. You can also reach us through our <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Discord community</a>. We are a fan site and can&apos;t help with game accounts, purchases or bans; please contact the game&apos;s own support for those.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
