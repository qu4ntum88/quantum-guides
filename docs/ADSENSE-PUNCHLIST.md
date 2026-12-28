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
search (noindex).

**What noindex does and doesn't do.** It tells Google Search not to count a page. It helps with the
Search side (thin, scaled and doorway pages across the index), and it tells Google which pages are
the site's real content. It does **not** hide the page from an AdSense reviewer, person or crawler,
who browses the site as a visitor does. So noindex is a partial fix. The real fixes are:

- **removing copied text from the site entirely** (done for the patch notes: the text is gone from
  every public page, not just hidden from search);
- **replacing other people's data with our own** (the Godforge dungeons, after the beta datamine);
- **raising the share of each page that is Quantum's own writing** (reviews, tier reasoning,
  legacy write-ups, patch reactions). This is the biggest lever, and the transcripts below are how
  to get there without writing everything again by hand.

Reference pages built from game data (kits, stats, status effects) are normal on game guide sites
that carry ads. They're fine when the site as a whole is mostly original work; the problem is when
they *are* the site.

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
  - **Godforge dungeon pages** (9, plus the index) out of search: data only so far (built from our own
    game files since 2026-12-06), no strategy on them yet.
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
3. **Tier moves don't need explaining one by one.** Every take card now shows the champion's
   current tier and the date of the review the take came from, so a monthly move reads correctly.
   The reasoning belongs in a "How I rank" section on the tier list pages, built from your tier list
   video transcripts (see below). Optional: six takes (Blue Beetle, Superman, Lobo, Mr. Freeze,
   Green Lantern, Black Canary Mythic+) state a tier in their text; a short "Update:" line would
   tidy those.
4. **Three thin guides** (under 400 words: 1 DCDL, 1 Invokers, 1 Void Hunters). Expand or
   unpublish. I can list them for you.
5. **Search Console:** follow the walkthrough at the end of this file.
6. **Wait 2–4 weeks** for the recrawl, then reapply in AdSense. Reapplying sooner gets judged on
   the old crawl.

### Transcripts: the fastest way to more original text

Your videos already hold the reasoning Google wants to see. Instead of you sifting through hundreds
of videos, the captions for the whole channel (612 videos) can be pulled automatically:

- **vidIQ** works but costs 5 credits per transcript, with 114 credits left this month, so it can
  only cover about 20 videos.
- **yt-dlp** (a free, open-source tool) can save the auto-captions of every public video on your
  own channel in one run, at no cost. It needs installing once (with your OK).

Once they're on disk they get sorted by type and turned into drafts for you to approve:

| Videos | Becomes |
|---|---|
| Monthly champion tier lists | "How I rank" section on the tier list page; the reason for each move, dated |
| Legacy piece tier lists | a write-up per legacy piece (in its pop-up and on its champion's page) |
| Patch note reactions | a short "Quantum's take" per update, next to the update's headings |
| Whale or Skip | reviews for the 37 unreviewed champions (checked against today's kit) |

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

## Search Console walkthrough

Do this once the latest deploy is live (the site shows the new "Latest update" card on the guides
hub). Property: `quantumgameguides.com` at https://search.google.com/search-console.

1. **Check for a manual action first.** Left menu → Security & Manual Actions → **Manual actions**.
   - "No issues detected": Google Search hasn't penalised the site. The rejection is AdSense only.
   - An issue listed: open it, then **Request Review** and describe what changed (copied patch notes
     removed, game-data pages taken out of search, data moved off another fan site, more original
     writing). The "Done" list above is that description.
2. **Resubmit the sitemaps.** Indexing → **Sitemaps** → under "Add a new sitemap" type
   `sitemap.xml` → Submit. Then do the same with `guides-sitemap.xml`. Both should show "Success".
3. **Ask Google to recrawl the key pages.** Paste each full address into the **search bar at the top**
   (URL Inspection), wait for the result, then click **Request indexing**. There's a daily limit of
   roughly 10, so spread them over two days:
   - `https://quantumgameguides.com/`
   - `https://quantumgameguides.com/games/dc-dark-legion/champion-tier-list`
   - `https://quantumgameguides.com/games/dc-dark-legion/legacy-tier-list`
   - `https://quantumgameguides.com/games/dc-dark-legion/guides`
   - `https://quantumgameguides.com/about`
   - three or four champion pages that have a review, and your newest guides
4. **Spot-check one noindexed page.** Inspect
   `https://quantumgameguides.com/games/dc-dark-legion/patch-notes` → **Test live URL**. It should say
   indexing isn't allowed because of a "noindex" tag. That's correct; don't request indexing for it.
   Don't use the Removals tool either; it's temporary and not needed.
5. **Watch, don't touch.** Indexing → **Pages**, over the next 2–4 weeks: "Excluded by 'noindex'
   tag" grows as Google recrawls, and the old legacy piece addresses show under "Page with
   redirect". Both are expected.
6. **Reapply in AdSense** after that: AdSense → **Sites** → quantumgameguides.com → **Request review**.

## Godforge and RavenPyros

**Done 2026-12-06: nothing in the repo reads RavenPyros data or loads an image from ravenpyros.com.**
The hub's link to RavenPyros was removed too (Quantum's call); the HellHades link stays for now.

- **Dungeon pages** are rebuilt from our own game files: `node scripts/sync-gf-dungeons.mjs --write`
  (Site Admin → Site → Game Data → "Update the dungeon pages"). Stages, waves, enemy levels and
  stars, energy cost and drop chances come from the client's config tables and match the old data
  exactly. Boss and minion kits come out as slot, icon, cooldown, Divinity cost and damage formula.
  Key art, portraits, ability icons and reward icons are local WebP in `public/godforge/dungeons/`.
- **What the current client can't give:** ability names and descriptions, currency names and the
  archetype bonus text. They're localization text the game downloads from its server (the client's
  language files are empty), so the skill cards say "Skill text isn't in the current game files
  yet". Old RavenPyros text was dropped rather than kept.
- **Hero sync** no longer reads `heroes-api.json` (deleted, with `sync-gf-heroes.mjs` and
  `merge-gf-attrs.mjs`). The old numeric hero ids in `legacy-ids.json` are frozen for the
  redirects; the archetype bonus text (five lines, one per archetype) is hand-kept in `sync-godforge.mjs`
  and gets checked against the hero screen on the beta.
- **Weapons** (export only, not on the site): godforge.gg's weapon pages replace the RavenPyros API.

**Re-check on the beta client (~2026-12-08):** re-run `node E:\GameAssets\Exports\_pipeline\godforge\update.mjs`,
then the dungeon sync (preview first), and check:

1. Whether the client ships English text (`Godforge_Data\StreamingAssets\Localizations\en.mpc`
   bigger than a 13-byte stub, or a cache under `AppData\LocalLow\Fateless Games\Godforge` after
   logging in). If yes, fill ability names/descriptions (`KIT_TEXT` in `sync-gf-dungeons.mjs`),
   currency names and archetype text from it.
2. Any new dungeon key or level the sync reports as skipped (add it to `ORDER` once released).
   Forge of Brokkr's kit stays held (`KIT_HELD`) until it's out.
3. Currency names (spelled out from icon names, e.g. "Lesser Strength Stones") and the meaning of
   ids 812, 813 and 1000 (Brokkrite, core weapon crafting boost, Beta Tokens). The old data
   called 1000 "Tokens of Valor"; no official post names it, so the page says "Beta Tokens" after its icon.
4. Annwn's affinity: the config says Eternal, which godforge.gg has split into Valor and Wrath.
5. What gear "Grade 1–5" quality means in game.
6. Passive ability icons: only passives whose icon file name matches their key get one (Fafnir's
   icon files are named Burning Breath, Hardened Scales, Venomous Breath, Weakened Scales).
7. Seven weapon icons not in the current client art (Hildglans, Pridwen, Inannor, Aegis, Golden Bow,
   Divine Bow, Huntress), and Frost Wand, which is in the game files but not on godforge.gg.
8. The video ids in `src/gf/data/dungeon-notes.json` (carried over from June).
