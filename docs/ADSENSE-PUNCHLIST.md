# AdSense punch list (December 2026)

Written 2026-12-06 from the three pages AdSense linked in its rejection, checked against the live site.
Numbers are from the live site on 2026-12-06 unless marked otherwise.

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

The AI-use line on About is not part of any of this. Google judges the content, not the tools used to make it.

## Done so far

- **2026-11-30:** data-only unit pages (Godforge, Invokers, Void Hunters) set to noindex; new
  homepage; thin guides unpublished.
- **2026-12-05 (deployed):**
  - every guide in a live sitemap with real dates
  - Contact page; Privacy, Terms, Disclaimer and Cookies rewritten
  - Google's consent message for the EU
  - About page under the Quantum name
  - 71 legacy piece pages removed (redirects)
  - champion tiers from one source, with dates
- **2026-12-06 (local, not yet deployed):**
  - champion page sections fold; a jump bar reaches each one
  - the take card's three template sentences (repeated on all 77 champion pages) are now a facts panel
  - **14 champion pages printed a red "null"** for empty fields; that's fixed
  - a broken link on the Invokers hub is fixed (Battle-stats has no Titan list)

## Punch list, most likely blockers first

### 1. The official patch notes are republished word for word (highest risk)

- `/games/dc-dark-legion/patch-notes` is about **40,600 words**, almost all of it the developers' own
  notes copied from Discord.
- The latest full patch note is also embedded on the homepage, the DCDL guides hub, and the Godforge,
  Invokers and Void Hunters hubs (`PatchNotesCard`, `WorldGameNews`).
- The homepage even advertises "every official patch note since 2024 in one archive".

This is the scraped-content pattern Google names, and crediting the source doesn't fix it. **Fix:**
noindex the archive, or turn each entry into a short Quantum summary ("what changed, who it matters
for") that links to the official post. On hubs, show the headline plus a two- or three-line summary
instead of the full text. Then reword the homepage line. The full text can stay one click away on an
unindexed page.

### 2. Champion pages are mostly game text (high risk: scaled content)

- 77 champion pages are indexed, each 1,900–3,300 words.
- Most of that is the game's own text: kits, stat curves, lore, the in-game A.C.C. guide.
- Quantum's own words (take plus notes) come to **under 150 words on every page**, and under 100
  on 36 of them.
- 37 champions have no Whale or Skip review behind their take.

To Google these look like one template filled 77 times. **Pick one:**

- **(a) Expand.** Write 200+ words of original analysis per champion: when to pull, best teams,
  build, mistakes to avoid. Start with the 36 shortest. The 38 missing reviews in the tracker do
  exactly this.
- **(b) Noindex until written.** Keep the pages public, but noindex champions without a full review
  until they get one, the same rule the other three games already follow (`isUnitIndexable`). That
  cuts the indexed set to about 40 strong pages.

My recommendation: do (b) now and (a) over time; each new review then re-adds a page to search.

### 3. Godforge dungeon pages come from another fan site's data

- 10 dungeon pages are indexed, about 250 words each.
- Their text is boss kit text from the RavenPyros data, which is another fan site's work.

That's scraped content. **Fix:** noindex them until each has Quantum's own strategy (the Dungeon Recs
admin tab is the place to write it).

### 4. Pages with too little text, or text that's only game data

| Page | Words | Problem | Fix |
|---|---|---|---|
| Infographics | 130 | images only | 150+ words on what each graphic covers and when it was made |
| Battle for Gotham planner | 113 | a tool with no explanation | short guide text: what it's for, how leagues use it |
| Champion tier list | 324 | ranking only | the tier criteria and what changed recently |
| Godforge dungeons index | 144 | list only | intro, or noindex together with item 3 |
| Status effects (Godforge 255, Invokers 1,136, Void Hunters 2,058) | — | game glossary text | noindex, or add which effects matter for which boss |

### 5. Thin guides still published

Three approved guides are under 400 words: 1 DCDL, 1 Invokers, 1 Void Hunters. Expand or unpublish
them. (Median DCDL guide: 844 words, which is fine.)

### 6. Accuracy

Six champion takes name a different tier than the badge: Blue Beetle, Superman, Lobo, Mr. Freeze,
Green Lantern and Black Canary Mythic+. The take card now dates the take and states the current
tier. A one-line "Update" in Quantum's words on each would close it out.

### 7. Keep adding original content

Google asks for a "reason to visit and return". This is what keeps approval once it's granted.

- **Whale or Skip backlog:** 38 champions. Each one adds a review guide and a full champion page.
- **Past event guides:** 12 drafts are being written now from the game files, for events with full
  data. Each needs Quantum's review before publishing.
- Patch-day reaction guides and History entries, as already planned.

## Before reapplying

1. Deploy items 1–5. Items 1–3 are code switches plus a little writing.
2. In Search Console, inspect and request indexing for the homepage, both tier lists, the guides
   hub and a few strong champion pages. Use the Pages report to confirm the noindexed pages drop out.
3. Wait for Google to recrawl (2–4 weeks) before resubmitting in AdSense. A resubmission against
   the old crawl gets the same answer.
4. Keep a short note of what changed (removed pages, added content). Google's reconsideration
   advice asks for examples of both.
