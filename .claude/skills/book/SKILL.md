---
name: book
description: Log books started, finished, rated or added to the to-read list in content/books/<slug>.md, the canonical book record, and fill every frontmatter field from sourced lookups (npm run book, lookup, lint:books). Holds the field reference and the tagging rules (white_male_author, author and book detail, places, rating). Use on "/book", "started X", "finished X", "add X to my books", "rate X", when backfilling book metadata or past reads, or when adding a new book field.
argument-hint: "[title: dates/rating, ...]"
---

# book

Every book is one `content/books/<slug>.md`: frontmatter, every key
present (an empty key is `null`, and the empty key is what makes a gap
visible), in `FIELDS` order (`scripts/books.ts`). This repo is public.
**Reading notes live in the Obsidian vault and never come here**: nothing
copied from a vault note.

The markdown under the frontmatter is the owner's **review**, shown on
`/books/<slug>`. Most books have none. Only the owner's own words, written
to be public: never draft, pad or edit one unasked, and don't report a
missing one as a gap. A prompt ("What stuck") is a `##`
heading, which the page sets above its text. A book
mentioned that is in `content/books/` links to `/books/<slug>`.

## Rules

- **Never guess** an ISBN, page count, URL or any author or book detail.
  Every value comes from a lookup or a source you can name.
- **Never overwrite a filled value without showing the conflict.** If a
  source disagrees with a value already in the file (e.g.
  `publication_year`), report both and leave it unless the owner says
  otherwise.
- **The slug never changes** once the book exists: other files point at it
  (`slug:` in `content/authors`, `content/series`, `content/stores`) and so
  does the feed id. Changing a title edits `title:` only.
- Only the keys in `FIELDS`. No `tags`, `category`, `type`, notes or
  review key (a review is the body).
- Commit as `books: log <titles>`, one commit per request.

## Per book

1. **Find or create the file.** Check it isn't there already
   (`grep -il '<title words>' content/books/*.md`). If not:
   `npm run book -- new "Title" "Author"` creates `content/books/<slug>.md`
   with every key `null` and `status: "to-read"`; it refuses an existing
   slug.

2. **Look up the metadata:**
   ```sh
   npm run lookup -- "Title" "Author"
   npm run lookup -- --isbn 9780375725760
   ```
   It suggests `isbn`, `pages`, `publication_year`, `cover_image`,
   `hardcover_id` and `wikipedia` with a source each (Hardcover, then Open
   Library, then Wikipedia), plus a StoryGraph search URL and Open Library
   place suggestions, and writes nothing. Check the matched title and
   author really are this book before using anything.
   - **Run lookups one at a time.** Parallel runs get `Connection reset by
     peer` from Open Library about half the time; a short pause between
     calls helps.
   - **Open Library's values need checking.** `publication_year` is often
     wrong (it is `first_publish_year` of whatever edition matched), and
     the ISBN is often an audiobook or odd edition. Record the year the
     book **first came out**, in the original language for translations.
     Prefer a print ISBN and confirm it with `--isbn`; that gives it a
     source.
   - `hardcover_id`, `storygraph_id`, `wikipedia` hold **full URLs**, not
     bare ids.
   - Hardcover and StoryGraph both return 403 to curl and WebFetch.
     WebSearch with `allowed_domains: ["hardcover.app",
     "app.thestorygraph.com"]` works. Hardcover wants the `/books/<slug>`
     URL (or use `HARDCOVER_TOKEN` in `.env`); StoryGraph wants
     `/books/<uuid>` (a `/book_reviews/<uuid>` URL has the same uuid).
     StoryGraph often lists one book under several uuids: when there's no
     clear main one, leave it empty. Both are optional: one quick attempt,
     then leave them empty without asking. For a large batch, delegate the
     searches to a subagent.
   - `wikipedia`: only an article about this book. If none exists, write
     `wikipedia: "none"` so the lint stops asking.
   - `cover_image`: prefer the lookup's value; a Wikipedia first-edition
     cover is fine.

3. **Ask, don't look up**, in one batched question for all books in the
   request. **Skip this step entirely for `to-read` books**: ask nothing.
   Leave `audible`, `copies` and the user-only fields empty (filled once the owner
   reads it), and write your recommended `places` without confirmation;
   the owner corrects them after reading. For every other status:
   - `audible` (true / false).
   - `copies`: which formats the owner owns, any of `physical`, `ebook`,
     `audiobook`; `[]` if none. The owner's alone: never look it up or
     infer it (not from `audible` either). Unanswered stays `null`.
   - `places`: **recommend** a list, don't ask open-ended. Draw on what you
     know of the book's setting, cross-checked against the lookup's Open
     Library place suggestions. Follow the `places` rule below. Say when
     you're unsure of a setting, and recommend none for nonfiction with no
     real setting. The owner confirms or edits before anything is written.
   - `rating` (1–8 integer, never rescaled), `started_at` / `finished_at`,
     `status`, unless the request already gave them.
   - Present books as a **numbered list**; for many books, ask in groups of
     10 (rating, plus proposed genres and places to confirm).

4. **`white_male_author` and the detail fields.** Follow the rules below
   exactly: research each new author from sourced bios, show a table with
   a source per author before writing, leave conflicting cases empty.
   Reuse the values from the author's other books if they have any. The
   same table carries `author_gender`, `author_poc`, `author_country`,
   `original_language`, `author_indigenous`, `author_lgbtq` and
   `author_died`, and the book's `debut`, `awards` and `challenged`, each
   with a source.

5. **Authors and series.** `author` is a list of plain names. Reuse the
   spelling already in `content/books/` (`Tess Gratton`, `James S.A.
   Corey`) rather than the cover spelling: `npm run lint:books` warns when
   a name matches an existing author ignoring case, dots and spaces but
   isn't identical. Match existing title punctuation within a series (the
   Expanse books use `’`). `series` reuses the existing spelling too
   (`grep -h '^series:' content/books/*.md | sort | uniq -c`); a series
   whose name collides with one of its own books is `<Name> (series)`, so
   a `series` value is never also a book title.

6. **Write the frontmatter.** `snake_case`, dates `YYYY-MM-DD` in quotes,
   strings in double quotes, lists as flow lists (`["a","b"]`), `null` for
   empty. Then `npm run books:fmt` to put every key back in `FIELDS` order.

## Finish

Run `npm run lint:books` (`--year YYYY` for one year, `--all` for every
book) and include any remaining gaps in the reply: not a total, just these
books. Then commit: `books: log <titles>`.

## Remote (cloud session, usually from the phone)

In a Claude Code cloud session (the `books` environment on claude.ai/code,
`HARDCOVER_TOKEN=injected` with the real token as a network secret, and
`NODE_USE_ENV_PROXY=1`), the
owner can't see files or run anything. A push to `main` deploys the site
(Cloudflare Workers Builds), so nothing lands without an explicit "ok".

1. **Do everything in the session:** create or edit the file, look up,
   tag, `npm run books:fmt`, `npm run lint:books`, `npm run generate`.
   Don't commit yet.
2. **Decide, then recommend.** Pick one value for every field you can
   source: when sources disagree, choose (first publication over a later
   edition's year, the most common edition's ISBN and pages, the setting
   over subject-tag noise) and say why in a few words. Don't ask the
   owner to choose between sources, and don't stop to ask for status or
   dates: a bare "add X" is `to-read`. A source that fails (e.g.
   Wikipedia rate-limiting the sandbox) leaves its field `null`, not
   `"none"`; mention it once.
3. **Reply phone-sized:** the recommendation as `field: value (source)`,
   one per line, then at most a few "Check" lines for the calls most
   likely wrong. No tables, no file dumps.
4. **Wait** for "ok" or corrections; apply them and repeat 3.
5. **After "ok":**
   - **New book:** commit `books: log <title>` on `book/<slug>`, push, and
     open a PR against `main`. Reply with the PR link.
   - **Status-only change** (started, finished, rating on an existing
     book): show the diff, and on "ok" commit `books: log <title>` to
     `main` and push.

## Field reference

| Field | Type | Notes |
| --- | --- | --- |
| `title` | text | As published. Editable; the slug doesn't follow it. |
| `slug` | text | Set by `npm run book -- new`. Never changes. |
| `author` | list | Plain names, existing spelling. |
| `series` | list | Existing spelling; `<Name> (series)` on a collision. |
| `series_number` | number | Position in the series. |
| `genre` | list | Lowercase (`non-fiction`, `memoir`). |
| `status` | text | `to-read` / `reading` / `read` / `abandoned`. |
| `started_at`, `finished_at` | date | `finished_at` empty = still reading. |
| `rating` | number | 1–8 integer, the owner's scale. |
| `pages` | number | |
| `publication_year` | number | First publication, original language. |
| `isbn` | number | Print edition, confirmed with `--isbn`. |
| `cover_image` | text | URL. |
| `wikipedia` | text | URL of an article about this book, or `"none"`. |
| `hardcover_id` | text | Full URL. |
| `storygraph_id` | text | Full URL. |
| `audible` | boolean | Listened to as an audiobook. |
| `copies` | list | Formats owned: `physical` / `ebook` / `audiobook`; `[]` = none, `null` = unknown. Ask the owner, never look it up; skip for `to-read`. |
| `places` | list | Region first, optional city (below). |
| `white_male_author` | boolean | The goal tag (below). |
| `author_gender` | list | `man` / `woman` / `nonbinary`, one per author. |
| `author_poc` | boolean | Any author a person of color. |
| `author_country` | list | Countries, plain names. |
| `original_language` | text | `English`, `Japanese`, … |
| `author_indigenous` | boolean | Any author Indigenous. |
| `author_lgbtq` | boolean | Any author publicly LGBTQ+. |
| `author_died` | list of numbers | Death years, author order. |
| `debut` | boolean | First book-length work of any author. |
| `awards` | list | Major juried prizes won. |
| `challenged` | boolean | ALA or PEN America lists. |

The schema is `bookSchema` in `shared/book-schema.ts`, used by the `books`
collection in `content.config.ts` and by `npm run lint:books`.

**Completeness tiers** (`npm run lint:books`):

- *required*: `author`, `genre`, `pages`, `publication_year`, `isbn`,
  `cover_image`, `audible`, `white_male_author`, `status`;
- *best-effort*: `wikipedia`, `places`, `hardcover_id`, `storygraph_id`,
  `author_indigenous`, `author_lgbtq`, `debut`, `challenged`, `copies`
  (`wikipedia: "none"` records "checked, no article"; `copies: []` means
  owns none and counts as filled; `copies` isn't flagged on `to-read`);
- *user-only*: `status`, the dates, `rating`.

### `places`

The region (a US state, else the country) and optionally the city as a
separate entry: `["California","Monterey, CA"]`. **Region first, city
optional:** always list the region (`England` for England), then add a
city only when the story is anchored there. Regions before cities in the
list. US cities are `City, ST` (`Monterey, CA`, `New York City, NY`), never
a bare US city; elsewhere the bare name if it is unambiguous (`Tokyo`,
`London`), else `City, Country` (`Cambridge, England`, `Halifax, Canada`).
The region is always present so a filter on a region catches city-set
books. Reuse an existing place's exact form before inventing one
(`grep -h '^places:' content/books/*.md`).

### `white_male_author`

Tracks the owner's yearly goal: books by authors other than white men must
outnumber books by white men. `false` counts toward the goal. Empty means
untagged (listed on `/audit`). The tagging rules are the owner's calls;
apply them as written:

- Women, nonbinary authors and trans authors count toward the goal
  (`false`). Trans men count.
- Men of color count, and that includes Latin American authors and authors
  of Middle Eastern heritage.
- A man whose sources say nothing about race or heritage is `true`.
- Jewish heritage on its own does not change this: a man whose sources
  state only Jewish or Ashkenazi heritage is `true` (Kotler, Foer, Silver,
  Gaiman, Keyes, Goldman). An Israeli author counts under Middle Eastern
  heritage (Harari).
- A co-written book is `false` if any of its authors is not a white man.
- Use the pronouns the author's own sources use.
- **Never infer from a name or a photo.** Research each new author from
  sourced bios (their own site, the publisher, interviews, Wikipedia). Show
  the owner a table with a source per author before writing anything, and
  leave a case empty for the owner to decide when the sources conflict.

### Author detail

These sit beside `white_male_author`, which stays the goal tag; they add
detail and never replace it. Same sourcing rule:

- `author_gender`: `man` / `woman` / `nonbinary`, one entry per author.
- `author_poc`: `true` if any author is a person of color. No finer
  ethnicity categories.
- `author_country`: plain country names, same style as `places`
  (`["Japan"]`). Dual nationality lists both (Donoghue: Ireland, Canada;
  Wilson: Canada, United States; Rand: Russia, United States). A
  birthplace alone does not count (Tolkien: United Kingdom).
- **Author names reuse the spelling already in `content/books/`**
  (`Tess Gratton`, `James S.A. Corey`), not the cover spelling; check
  existing books before writing a new author name (`npm run lint:books`
  warns on a near match).
- `original_language`: `English`, `Japanese`, … A book counts as translated
  when this is not English. There is no separate `translated` field.
- `author_indigenous`: `true` if any author is Indigenous anywhere (Native
  American, First Nations, Inuit, Métis, Māori, Aboriginal Australian,
  Sámi, Native Hawaiian, …), by the author's own statements **and**
  recognition by their nation or community. Disputed heritage claims stay
  empty for the owner to decide.
- `author_lgbtq`: `true` if any author has publicly identified as LGBTQ+.
  No public statement is `false`.
- `author_died`: death years of the authors who have died, in author
  order; empty when every author is living. Living-at-read is derived from
  `finished_at`.

### Book detail

Sourced the same way:

- `debut`: `true` if this is the first published book-length work of any
  of its authors (any genre, poetry and story collections included;
  chapbooks and edited anthologies don't count). A pen name counts from
  its own first book.
- `awards`: major juried prizes the book **won**, plain names (`Hugo
  Award`, `Pulitzer Prize for Fiction`, `Booker Prize`). No finalists,
  shortlists or "best of" lists. Empty means none; "has awards" is
  derived, not stored.
- `challenged`: `true` if the book is on an ALA Top 10 Most Challenged list
  (annual or decade Top 100) or in PEN America's Index of School Book Bans.

### `rating`

**A uniform 1–8 integer scale across every book, and may be aggregated
directly. Never rescale: these are the owner's own judgments.**

## What is not logged

Technical books (programming, engineering references), abandoned books, and
Audible items that aren't books (soundscapes, Audible Original
documentaries). Ask before logging anything borderline.

## Backfilling past reads

For books the owner read but never tracked, dates are estimated, never
inferred silently. Propose the full schedule and get approval before
writing.

- **Length from pace:** days = pages ÷ pages per day. Audiobooks about
  67 p/day (the owner's tracked aggregate); a series read as a binge
  50–75 p/day; standalone print about 30 p/day. Ask if the owner gives a
  different pace.
- **Order:** keep every series in order against the books of it already
  logged, and never start a book before its `publication_year`. Shifting
  other backfilled books is fine if the order stays right; real dates the
  owner tracked are not moved.
- **The Audible library order is a timeline** (newest at the top) when the
  owner shares screenshots of it: place each untracked book between its
  logged neighbours.
- **Spread, don't pile up:** put gaps between groups so years carry a
  plausible count, and show the per-year distribution with the proposal.
- Placeholder dates (a series all on one day, `YYYY-01-01`) may be
  replaced; ask first.

## New field

A new book field touches all of these, in one commit:

1. `shared/book-schema.ts`: the `books` schema (and the `Book`
   interface in `app/lib/book.ts`, kept in step with it).
2. `FIELDS` in `scripts/books.ts`, then `npm run books:fmt` to add the key
   (as `null`) to every book.
3. This skill's field reference, with its tagging rule if it has one.
4. The tiers in `scripts/lint-books.ts` (`npm run lint:books`).
5. `FIELDS` in `app/composables/useLedger.ts`, or the pages won't load it.
6. If boolean: `NULLABLE_BOOLEANS` in `app/lib/book.ts`, which both
   `app/composables/useLedger.ts` and `server/utils/books.ts` use to undo
   Nuxt Content's null-to-`false` (CLAUDE.md, Gotchas).
7. If a diversity field (an author field a lens reads): `DIVERSITY_TAGS`
   in `app/lib/audit.ts`, so `/audit` lists the gaps.
8. The book's page: `traits()` in `app/lib/kin.ts` if other books can
   share it. The details there are a fixed, short list: add a row only if
   the owner asks.
