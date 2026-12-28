# Editorial playbook

How Claude drafts content for Quantum Game Guides. Claude is the junior editor: it drafts, Quantum edits, approves and decides when each piece goes out. The patch-day skill (`.claude/skills/patch-day/SKILL.md`) runs on these rules, and so should any other drafting session.

## 1. Drafts only

- Every guide is saved as a `guides` row with `status = 'pending'`, `author = 'Quantum'`. Every History entry is an `entity_history` row with `status = 'pending'`. Nothing Claude writes is public until Quantum approves it.
- Never set `status = 'approved'`, never edit an approved row, never overwrite an existing id. `node scripts/patch-day.mjs draft <file>` enforces all of this, so use it instead of hand-written SQL inserts.
- Never commit or push without Quantum saying so. `git add` is its own tool call (see the commit hook in CLAUDE.md).
- Quantum trickles drafts out a few at a time. Don't pad a run with filler to look productive. One sharp post beats three thin ones.

## 2. The NDA gate (creator program)

- The site covers **released** content only.
- Nothing from `E:\GameAssets\Exports\dcdl\_nda\` is ever published, named in a draft, quoted in a chat answer meant for the public, or committed. The NDA change report is read for context only: to know what *not* to write.
- Game-file art (event banners, champion art) is used only once the content is live per §3.
- The `draft` command refuses any text that names an item the vault holds back, and never prints the name it matched. If it refuses, remove the mention. Don't try to work around it.

## 3. Fact-check order

Before a draft says anything is out, live, changed or coming, check in this order:

1. **`patch_notes`** (per `game`): what actually shipped. Release wording in a patch note is the strongest source.
2. **`game_posts`**: every official Discord post since 2024-06. Filter by `game` / `kind` / `posted_at`; search `body` with `ilike`. Event start posts ("X has started!", "X is live") confirm an event went live. An official page a post links to for "the full details" (invokers.com news, godforge.gg) counts as part of that post; read it rather than leaving the draft thin.
3. **Site data** (`heros.json`, `legacy.json`, the Invokers/Godforge/VH data files): what's on the site's roster.
4. **The game-data export**: kit numbers and values, for released content only.

Rules that come up every time:

- **A teaser is not a release.** "Coming next week", "get ready", "he's still out there", a roadmap or a feedback-report plan are announcements. Write them as "planned" or "announced", with the date of the post, and never as "out".
- Dev plans are always "subject to change": say so when a draft leans on them.
- **Facts only from the posts.** If a post doesn't name it (e.g. which legacy piece came with an ascension), don't guess; leave it out and flag it for Quantum.
- **Linking a legacy piece:** there are no legacy piece pages (since 2026-12-05). Link a unique piece to its owner's champion page with `#legacy` (owners in `src/dcdl/data/legacy-owners.json`) and a shared piece to `/games/dc-dark-legion/legacy-tier-list?piece=<id>`. Old `/legacy/<id>` links in stored guides are rewritten when the guide renders, so they still work.
- Direction matters: "slightly adjusted Green Arrow's base Attack" is a `change`, not a buff or nerf, because the post doesn't say which way.
- Some DCDL content rolls out per server ("Hypertime Tracker updates on some servers"). Use the History `servers` note, never claim a global date.
- Void Hunters is pre-launch: everything is a test, a plan or a dev update. Godforge is in beta tests (Duels minigame, Beta 2). Say so.

## 4. Voice

Write the way Quantum writes. **`docs/VOICE.md` is the reference** (built 2026-12-06 from his video transcripts): how he talks, how speech turns into writing, and the "not a template" rules. Read it before drafting anything, and especially before drafting from a video.

- First person, plain and direct. Open with the point: what changed and who should care.
- Short paragraphs. Concrete numbers ("up to 1,600% of his ATK", "15% Crit Rate per ally"), bolded when they are the headline.
- No hype words ("insane", "game-changing"), no filler intros, no em dashes (use a colon, comma or full stop).
- Name things exactly as the game does, in the game's capitalisation.
- Link to the site's own pages: champion pages (`/games/dc-dark-legion/heros/<id>`), tier lists, Best Teams, Invokers unit pages (`/games/invokers/heroes/<slug>`), and so on.
- **No fixed set of sections.** Headings come from what the piece covers, worded for that piece. "Final Thoughts" is no longer required (it was in 84 of 93 guides by Dec 2026, which is part of what made them read as templated); end where the point ends, with a link to the relevant tier list or page if it helps.
- Titles and descriptions are written for each guide: a video-based guide starts from his YouTube title, and its description is one of his own sentences.
- Opinions are Quantum's. Claude never invents a take, a ranking or a "this is the best" call. The takes come from his own words: his existing site text or **his videos** (the transcripts in `E:\GameAssets\Exports\_transcripts\`, matched to YouTube ids in `_youtube\video-map.csv`). Without a source in his words, lay out the facts and flag it.
- Before saving drafts, run `node scripts/check-guide-variety.mjs --file <drafts.json>`: it flags title phrases, description wording, headings and section lists that repeat across guides. Reword what it flags.

## 5. No take slots, no placeholders

The whole guide is Quantum's take, written in his voice, so there is **no `My Take` section** and no `[QUANTUM'S TAKE]` placeholder paragraph (dropped 2026-11-27: Quantum approves drafts as they are, and the placeholders went live). Every draft must be complete and publishable as written: no "replace this", TODO, TBD or `[fill in]` text anywhere. If something can't be written from the facts, leave it out and mention it in the report to Quantum instead. The `draft` validator rejects placeholders and a "My Take" heading.

History entries leave `take` empty unless Quantum's own existing text says it (e.g. his champion `quantumsTake`); then set `take_source` to where it came from.

**Dates (Quantum, 2026-11-30): the site must never look like everything was published on one day.** Approving keeps a draft's `pub_date`, so set it right when drafting (`"pub_date"` in drafts.json; the `draft` command refuses future dates and warns when it's missing):

- **News, patch and event posts** carry the date of the official post or event start they cover (a back-catalogue event guide = the event's start date; a patch write-up = the patch date; a feedback report = its post date).
- **Guides written from one of his videos** carry the video's upload date (Quantum, 2026-12-06), and the video's id in `video_id`. Where the game changed after the video, add a dated note saying what changed instead of rewriting his take.
- **Evergreen pieces** (top 5s, faction and mechanic deep-dives, how-tos) go out one per **Monday**. Back-catalogue ones take consecutive past Mondays, never two on the same Monday, and never a Monday before the release of any champion, legacy piece or system the piece names (check `event-history.json` / `patch_notes`).

## 6. Guide format

- `body` is the blocks envelope `{"format":"qgg-blocks","version":1,"blocks":[…]}`. Block types: `heading` (h2), `subheading` (h3), `paragraph` (`rich: true` for inline HTML, optional `align`), `list` (plain-text items), `image` (`url` + `caption`).
- Rich text allows only `strong`, `em`, `u`, `a`, `span`, `br`, with classes from the `qgg-*` vocabulary in `src/dcdl/lib/guide-blocks.ts` (`qgg-sm`, `qgg-lg`, `qgg-c-gold|red|green|blue|purple|muted`, `qgg-f-serif|display|mono`). No inline styles.
- The meta line under a unit image is a centered muted paragraph: `<span class="qgg-c-muted qgg-sm">Warrior · Physical DMG · A tier</span>`.
- Images: `game_posts.images` URLs (already in Supabase storage), site art paths, or uploads via `node scripts/patch-day.mjs upload <file> guides/<game>/<guide-id>/<name>.webp` (converts to webp, max 1600px; DCDL full art is 3–7 MB, so always upload it rather than linking the PNG). Set `cover_image` on every guide.
- `id` is a lowercase-hyphen slug that reads like the title. `description` is one sentence for the card and the meta description, never left empty.
- `tags` are lowercase. The `draft` command adds every tag `src/lib/guide-tags.ts` finds in the text (champions, legacy pieces, units, factions, bosses, modes, systems, spend levels, the game; up to 20) after the ones given; `node scripts/guide-tags.mjs` does the same for saved guides. Tags show as chips at the end of the guide (a unit tag links to its page, others to the hub filtered by `?tag=`) and go into the page's `article:tag`, keywords and Article structured data.
- `video_id`: the YouTube id of the video it was written from. The page shows it as a click-to-play video under the title, and the structured data names it.
- `guides.game` picks the section: `dcdl`, `godforge`, `invokers`, `voidhunters`.

## 7. Where Quantum reviews

- Guides: Site Admin `/admin` → <game> → Guides (drafts are marked "DRAFT · not public"), or Studio → Review Queue → "Read draft".
- History: Site Admin → DC: Dark Legion → History.
