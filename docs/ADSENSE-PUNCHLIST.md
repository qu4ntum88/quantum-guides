# AdSense punch list (December 2026)

Written 2026-12-06 from the three pages AdSense linked in its rejection, checked against the live site.
Updated the same day after the second round of fixes.

## What Google is actually checking

The three pages (Manual actions → thin content; AdSense → content and user experience; Publisher
Policies → spam policies) come down to five tests:

1. **Is most of each page original?** Google names *scraped content*: "republishing content from
   other sites without adding original value", including when you credit the source. It also names
   *scaled content*: many pages generated from one template or feed.
2. **Is any page thin?** "Pages with little to no content", *doorway* pages (many near-identical
   pages built to catch searches), and pages "optimized for specific keywords".
3. **Is text repeated?** "Minimize repeating long segments of text in different pages of your site."
   Their fix: expand each page, or merge pages.
4. **Does navigation work and lead somewhere real?** No missing pages, no links to irrelevant,
   misleading or near-empty pages, and menus that reflect real sections.
5. **Is it accurate and honest?** The site must not claim content it doesn't have, and the
   information must be right.

Google's own fix for pages that don't meet this is to expand them, merge them, or keep them out of
search (noindex). A noindexed page stays on the site and stays linked; it just isn't counted.

The AI-use line on About is not part of any of this.

## Done

- **2026-11-30:** data-only unit pages (Godforge, Invokers, Void Hunters) noindex; new homepage;
  thin guides unpublished.
- **2026-12-05:**
  - every guide in a live sitemap with real dates
  - Contact page; Privacy, Terms, Disclaimer and Cookies rewritten
  - Google's consent message for the EU
  - About page under the Quantum name
  - 71 legacy piece pages removed (redirects)
  - champion tiers from one source, with dates
- **2026-12-06, round 1:**
  - champion sections fold, with a jump bar
  - the repeated take-card sentences became a facts panel
  - red "null" fixed on 14 champion pages
  - broken Invokers link fixed
- **2026-12-06, round 2:**
  - **Official patch notes are no longer republished.** The hubs (DCDL, Godforge, Invokers, Void
    Hunters) show a short "Latest update" card: date, title and the update's section headings,
    never the developers' text. The archive is now an **Updates** list in the same form, out of
    search. The full text is untouched in Supabase (`patch_notes`: 110, `game_posts`: 781 official
    posts), where the patch-day work reads it.
  - **37 champion pages without a published review are out of search.** They stay public and
    linked. A champion page goes back into search by itself when its review guide is approved
    (approval refreshes the site); it joins the sitemap at the next deploy.
  - **Godforge dungeon pages** (10, plus the index) out of search: their kits come from RavenPyros.
  - **Status effects pages** (all three games) out of search: they're the game's own glossary text.
  - **Battle for Gotham planner** now has a written section under the tool: what it's for, how to
    use it, how sharing works.
  - All of these are out of the sitemap.

What's in search now: the homepage, About/Contact/legal pages, every published guide, both DCDL tier
lists, Best Teams, Combat Cycle, Supreme Commander, Event History, Base Skins, the Gotham planner,
infographics, community votes, 40 reviewed champion pages, and each game's hub and tier list plus the
unit pages that have a take.

## What Quantum needs to do

### Before reapplying (this week)

1. **Infographics page.** Three of the four graphics are other creators' images with no
   description. Add two or three sentences under each in your words: what it shows, who it's for,
   when it was made. Without that, it's other people's work and Google will weigh it that way.
   (Site Admin → DC: Dark Legion → Infographics.) The alternative is to take the page out of search.
2. **Champion tier list intro.** The page is mostly tiles (about 320 words). A short paragraph on
   how you rank (what S+ means, which modes count most, how often it changes) makes it your page,
   not a grid.
3. **Six out-of-date takes.** Blue Beetle, Superman, Lobo, Mr. Freeze, Green Lantern and Black
   Canary Mythic+ name a tier that isn't their current one. One "Update:" line in each take.
4. **Three thin guides** (under 400 words: 1 DCDL, 1 Invokers, 1 Void Hunters). Expand or
   unpublish. I can list them for you.
5. **Search Console**, once the deploy is live:
   - Sitemaps → resubmit `sitemap.xml` and `guides-sitemap.xml`.
   - URL Inspection → request indexing for the homepage, both tier lists, the guides hub and three
     or four reviewed champion pages.
   - Pages report over the next weeks: the noindexed pages should move to "Excluded by 'noindex'".
6. **Wait 2–4 weeks** for the recrawl, then reapply in AdSense. Reapplying sooner gets judged on
   the old crawl.

### Ongoing (this is what keeps approval)

- **Whale or Skip reviews for the 37 unreviewed champions.** Each one adds a guide and puts a
  champion page back in search. Send the old transcripts when you can; I'll check each against the
  current kit and flag what changed since the video.
- **Past event guides.** 12 drafts from the game files are being written as pending guides; read
  and approve them in Site Admin.
- **Patch day:** a short write-up in your words for each update ("what changed, who it matters
  for") does more than any amount of copied notes ever did.
- **Godforge dungeons:** after the beta datamine (in about two days), rebuild the dungeon pages
  from our own game files, then add your strategy per boss. They go back into search then.

## Godforge and RavenPyros

The dungeon data was saved into the repo in June (`src/gf/data/dungeons.json`,
`dungeon-stages.json`), so the site no longer depends on RavenPyros being up. Two things still lean
on him: the images on those pages load from ravenpyros.com, and the kit text is his copy of the
game's text. Copying his site wholesale wouldn't fix AdSense (still someone else's content), so the
plan is: beta datamine → boss kits, stages and icons from our own files → Quantum's strategy on top.
The game files already give us boss stats, portraits and skill icons
(`E:\GameAssets\Exports\godforge\bosses\`); the boss skill text is what the beta datamine needs to
confirm.
