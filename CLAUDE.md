# books.gritts.net

A static reading ledger built from the frontmatter of `content/books/`,
one hand-edited `<slug>.md` per book, the canonical book record (the
`book` skill).

## Rules

- **UI:** follow `.claude/skills/books-ui/SKILL.md` strictly, and use
  `/styleguide` as the visual reference. A new token goes into `main.css`
  (both themes plus `@theme inline`) and onto `/styleguide` before it is used.
- **Vault:** the Obsidian vault no longer holds book data and nothing here
  reads from it. Reading notes stay there and never enter this repo (it's
  public). A review is different: the owner writes it for the site, under
  a book's frontmatter.
- **Data contract:** the schema is this repo's: `shared/book-schema.ts` plus
  the `book` skill (`.claude/skills/book/SKILL.md`). A new field follows
  the skill's New field checklist.
- **Deployment:** Cloudflare Workers Builds (`wrangler.jsonc`, static
  assets from `.output/public`) builds and deploys every push to `main`.
  Keep non-production branch builds off: `wrangler preview` would need a
  `previews` block. DNS is out of scope.
- **Cloud sessions:** the `books` environment on claude.ai/code
  (`npm ci` setup, allowlisted lookup hosts, `HARDCOVER_TOKEN=injected`
  with the token as a network secret for `api.hardcover.app`, so
  `hc()` sends no header, and `NODE_USE_ENV_PROXY=1`, without which
  Node's `fetch` bypasses the proxy that adds the secret). Wikipedia
  rate-limits the sandbox (429), so `wikipedia` may stay `null` there.
  Book logging there follows the `book` skill's Remote section.

## Commands

- `npm run dev`: dev server on http://localhost:8008
- `npm run lint`: Biome. It doesn't catch undefined names in `.vue`
  templates or scripts, so load the page to check.
- `npm run generate`: static build into `.output/public`
- `npm run book -- new "Title" "Author"`: creates `content/books/<slug>.md`,
  every key null, `status: "to-read"`; refuses an existing slug
- `npm run lookup -- "Title" "Author"` (or `-- --isbn <n>`): suggests
  sourced metadata from Hardcover, Open Library and Wikipedia; writes
  nothing
- `npm run lint:books` (`--all`, `--year YYYY`): gaps by tier, structural
  checks, near-duplicate author spellings
- `npm run books:fmt`: rewrites every book in `FIELDS` order
  (`scripts/books.ts`), every key present

## State (as of 2026-12-01)

Phases 1 to 3 are done, and the redesign approved as
`prototypes/11-dots.html` is in: a flat field (forest by default; the prototype was blue), white ink, every book a
dot. Five pages, `/`, `/books`, `/authors`, `/series` and `/bookstores`,
linked from `<SiteNav>` (2026-12-04, upper right: "Home" as a plain link,
then the search button on `/` and `/books` only, then a hamburger menu, a
reka-ui dropdown on `bg-field-card`, holding Books, Authors, Series and
Bookstores, the current one medium weight, and "Cycle theme" with the
palette icon, which steps the palette and keeps the menu open; at the top
of every page, not fixed, since fixed it covered content on small screens).
Search (2026-12-02): the nav's search button or the `/` key (when not
typing in a field) opens `<SiteSearch>` under the nav; Escape closes it
and clears everything. It matches title, author and series, every word,
ignoring case, accents and curly apostrophes (`app/lib/search.ts`). On
`/` it is a reka-ui combobox: non-matching grid dots fade (`faded`,
`--faded` 20%), the count line ("N books match", live) says so, and the
list shows the first 8 matches, being read first, then newest finish;
choosing one (arrows + Enter, or a click) pins that book's card on its
dot, scrolling the grid into view if needed. On `/books` it filters every
tab's list and count; Finished still follows the year filter, and the
summary line says so.
The dashboard is the rest of `/`, below the grid (merged 2026-11-24 so
visitors find it); `/dashboard` redirects to `/#numbers` (`routeRules`).
The year filter on `/` and on `/books` opens on the current year
(`useLedgerYear`); the choice isn't saved.

- `/`, first section (`#books`): every finished book as one dot, every
  year, newest first, about 3:1. The books being read (`status: reading`,
  `reading` from `useLedger`, newest start first) come first, lens fill
  plus a slow opacity pulse (`animate-reading`, `motion-safe:` only); they
  aren't in the "N Books" count, the span, the year filter or any chart,
  and their card reads "Reading since <started_at>". Under the title "One dot for every book
  I've read, newest first, 2026–2011." (to the build year), and under the grid, after the legend and
  only from `sm` up, a link to the first chart reading "2026 by the numbers" (follows the year filter;
  `<DotGrid>`'s slot). Centered
  from `sm` up; on a phone it starts at the top. Hover, click or arrow keys open the book card
  (`<BookCard>`); a click pins it (hover no longer moves or closes it)
  until Escape or a click outside. The legend (`<DotLegend>`) picks what the dots read from a dropdown
  styled like the year filter, listed alphabetically
  (White men, Gender, Authors of color, Translated, American, Audiobook,
  Indigenous, LGBTQ+, Debut, Award winner, Challenged, Before 1989
  (`publication_year` < 1989 solid); `app/lib/lens.ts`,
  shared through `useLens()`, kept as `books-lens`). Nothing else in the
  section. The same legend sits with the year filter (picker beside it, key below) on each dashboard dot
  chart (`<DashPage legend>`). Award winner has no unknown: no `awards` means none.
  The annual goal (2026-12-02) is the exception: each year names its goal
  as a lens in `content/goals.yml`, and the chart has no picker. A year
  with a goal shows that lens's three rows, its key, and a caption ending
  with solid minus ring (labels go mid-sentence through `midSentence()`,
  which keeps "American", "Indigenous", "LGBTQ+", "1989 or later"). A year
  without one (before 2025) shows no dots, only "No goal in 2024." Under
  "All", one `<DotRows>` row per year with a goal and books, newest first,
  each filled by its own lens, solid minus ring at the row's end, and a
  generic key (Toward the goal, Against it, Neither); the caption counts
  the years left out. The goal is met when solid outnumbers ring; there is
  no verdict line (`verdict()` in `ledger.ts` is unused).
- `/`, the rest: one chart per full-height section, all on the field, in this
  order: by the numbers (one sentence: books, pages, pages a day, average rating, median days to finish), annual
  goal, by month (by year under "All"), by rating, by length (pages), by
  reading time (days to finish), by decade, by book age (when read), by genre, by author, by
  location (the map). The page snaps section to section (`snap-always`;
  mandatory from `sm`; a phone scrolls freely, no snap; set on <html> by
  the page), with one dot per section on
  the right edge (`<ScrollDots>`, the grid first, hidden below `sm`), the current one full
  ink and larger, the rest faded; clicking one scrolls to it. An up
  chevron above the dots and a down chevron below step to the previous or
  next section. Each
  section's caption is static: hovering a dot opens its book card but
  doesn't change the caption.
- `/books`: the table of books by status (Finished, Reading, Up next,
  Abandoned). Finished follows the year filter and sorts; Up next carries
  the goal projection.
- `/books/<slug>` (2026-12-16): one book, on the field. First its related
  books: a sentence, "4 other books [set in Texas]", whose end is a
  dropdown (`<FactSelect>`, home's lens picker at the sentence's size) of
  the facts finished books share with it (rating, month, genre, places,
  awards, author tags), each with a count. The pick lights those books among every
  finished book's dot; a dot's card links to its book, and the arrow keys
  step through the lit ones (Enter opens it). It opens on the
  rarest fact with 3 or more books (`openingFact`). Then the details, only the eight the
  owner chose (rating, published, length, genre, set in, debut, written in,
  author's country; don't add more unasked), a gap as "Not recorded", full width, or a left column with the review on
  its right when the file has text under its frontmatter (below `lg` the
  review comes first); and links to the books finished before and after it
  (none for an unfinished book, whose dot comes first as an unread ring).
  The dots keep the white-men tag, no lens picker. Titles on `/books`, in
  the book card and in the place card link here. A title over 40 characters
  is set in `text-verdict`.
- `/series` (2026-12-01): one `<DotRows>` row per series, grouped under
  Finished (tracked, every volume read), Reading (tracked, not all read)
  and Not fully tracked; most read first in each. All 28 are tracked
  (2026-12-01): 20 finished; reading: The High Republic, The Shadow Saga,
  The Murderbot Diaries, The Culture, Hannibal Lecter, The Hunger Games,
  Dune, Holt CO (Plainsong, Eventide, Benediction only). A series that
  reaches 2 read books shows under Not fully tracked until it gets a list
  (the `series` skill).
- `/bookstores` (2026-12-01, done 2026-12-04, in `<SiteNav>`'s menu): independent bookstores only, one `<DotRows>` row
  per store, books in the order bought, unread as dotted rings; most recent
  visit first. Price isn't tracked.
- `/[year]` (2026-12-02, unlinked like `/audit`): the year in review,
  `/2011` to `/2026`, on the page surface. Any year with a finished book;
  anything else (not four digits, or no finished book) is a 404. Every dot
  on it reads the year's goal lens (White men when the year has none, and
  the goal section says so). Sections: Top rated (every book at the year's
  highest rating), Longest and Fastest finish (`REVIEW_TOP`, 5; fastest
  needs both dates, a tie goes to the longer book), the goal split (solid
  minus ring), New authors (no read book by them finished in an earlier
  year, nor one read with no finish date), Series finished (tracked series
  only, every volume read and the last finish in that year; untracked
  series never count). Rows are `<ReviewBooks>` (dot opens the book card)
  or `<DotRows>`. Nothing links to it, so `nuxt.config.ts`
  (`reviewRoutes()`) adds one prerender route per year with a finished book,
  read from `content/books/` at build time.
- `/audit` (2026-12-02, hidden: not in `<SiteNav>`,
  `noindex`): read books with a gap, one section per gap with its count:
  no rating, missing diversity tags (each book's missing ones as badges),
  no finish date. On 2026-12-02 only 6 books lacked a tag (`author_lgbtq`).

The redesign dropped the "Every year" panel and the Author / Format switch
on the month chart, and later the audiobook share and "Where it was set".
The map is "By location": states or countries shaded white by book count,
empty regions faint, split by field-colored gaps (`<PlaceMap>`). Hover, click
or focus on a shaded region outlines it and opens `<PlaceCard>`: its books
for the year, newest finish first, scrolling past about ten (click pins it,
as with the book card). US / World persisted under `books-map`.

Under "All" the Finished list on `/books` includes read books with no
finish date, which the home grid and the charts leave out. Since the 2026-11-22 backfill there are none (293 read books, all
dated), so the counts agree.

## Where things are

- `.claude/skills/book/SKILL.md`: the `book` skill. Logging books, the
  field reference, every tagging rule, and the New field checklist.
- `app/lib/ledger.ts`: the panel math.
- `app/lib/derive.ts`: derived fields (place regions, genres, Wikipedia URL).
- `app/pages/authors.vue`, `app/lib/authors.ts`: `/authors`, one `<DotRows>` row per author
  read `AUTHOR_MIN_BOOKS` (3) times or more, every year, undated reads
  included. Change the minimum there. An author with a hand-kept
  `content/authors/*.yml` bibliography (the `authors` collection) shows all
  of it in publication order, unread as dotted rings; titles match
  books ignoring case, punctuation and a leading "The", or by `slug:`.
  `npm run bibliography -- "<name>" [--write]` drafts one from Hardcover
  (`HARDCOVER_TOKEN` in `.env`, 2 requests a run, 60 an hour allowed). The
  draft is noisy (anthologies, wrong years, YA tags): check it by hand.
- `content/goals.yml`, `app/lib/goals.ts`, `useGoals()`: the yearly goal,
  `<year>: <lens id>` (2025 and 2026 `wm`, 2027 `before-1989`). The
  `goals` collection has an empty schema, so the years land in `meta`;
  `parseGoals()` throws on a lens id not in `LENSES`, failing the build.
  2027 shows once it has finished books.
- `app/lib/tracked.ts`: `fillTracked()`, the matcher both tracked lists
  share. An entry takes the book with its `slug:` (any book), else a
  candidate with the same title ignoring case, punctuation and a leading
  "The", else one with the same title before a subtitle, only if exactly
  one candidate has it (so "Star Wars: …" titles don't collide). Unmatched
  candidates go last.
- `app/pages/series.vue`, `app/lib/series.ts`: `/series`, every series with
  `SERIES_MIN_BOOKS` (2) read books or more, plus every tracked one. Rows
  order books by `series_number`, then publication year, then finish
  (many High Republic books have no number). Labels drop the books'
  " (series)" suffix (`seriesLabel`). A tracked series has a hand-kept
  `content/series/<slug>.yml` (the `series` collection: `name` exactly as
  the books' `series:` spells it, optional `author`, `volumes` with
  `position`, `title`, `year`, optional per-volume `author`, `slug`,
  `hardcover`). Only whole positions are listed. Novellas at fractional
  positions are kept as comments, and uncommenting one counts it.
  `npm run series -- "<name>" [--as="<Hardcover name>"]... [--id=<n>] [--write]`
  drafts one (2 requests a run). The `series` skill
  (`.claude/skills/series/SKILL.md`) cleans the draft against Wikipedia
  and shows it before writing. Hardcover is unreliable here: Red Rising
  is only the first trilogy, and The High Republic mixes in comics and
  middle-grade books.
- `app/pages/bookstores.vue`, `app/lib/stores.ts`: `/bookstores`. One hand-kept
  `content/stores/<slug>.yml` per store (the `stores` collection: `name`,
  `url`, `city`, `address`, `lat` / `lng` (WGS84, from Nominatim), `trips` of `date` and `books` with `title`, `author`,
  optional `slug`). Books match `content/books/` through `fillTracked()`;
  a book not there is an unread placeholder.
  `<StoreMap>` shows them in two fixed views: US states, each city a dot
  (click to open; cities within 40 km share the dot and street map of the
  one with the most stores, `app/lib/metro.ts`), then every street of that city
  with a dot per store. `npm run streets -- "<city>"` writes
  `public/geo/streets/<slug>.quantized.json` from OpenStreetMap (Overpass,
  one request): the stores' extent padded 1.5 km, 8:5, projected with
  `app/lib/mercator.ts` and delta-encoded in quarter pixels
  (`scripts/quantize.ts`), drawn as relative SVG paths. Rerun when a new
  store falls outside the box.
- `app/pages/audit.vue`, `app/lib/audit.ts`: `/audit`. `DIVERSITY_TAGS`
  is the author fields the lenses read (`white_male_author`,
  `author_gender`, `author_poc`, `author_indigenous`, `author_lgbtq`,
  `author_country`, `original_language`); null or an empty list is missing.
- `server/routes/feed.xml.ts`: `/feed.xml`, an Atom feed of finished books
  (`read` with a `finished_at`), newest finish first, prerendered. Entries
  link to the book's page; ids are `tag:books.gritts.net,2026:<slug>`, from
  before the pages existed, so keep them. Linked site-wide as `rel="alternate"` in
  nuxt.config `app.head`. `/books.csv` and `/llms.txt` sit beside it, all
  reading books through `allBooks()` (`server/utils/books.ts`, with the
  null-boolean fix).
- `app/composables/usePageMeta.ts`: link previews (`useSeoMeta`: og: and
  `twitter:card`, absolute on `https://books.gritts.net`). Every public page
  calls it with its title, its summary line as the description, and its
  path; `/audit` doesn't. All share one image, `/og.png`
  (`server/routes/og.png.ts`, prerendered, so every `npm run generate`
  redraws it): the home grid at 1200×630, the default field read from the
  first `--field-light` in `main.css` (oklch converted to sRGB hex), white
  dots by the White men lens, drawn as SVG and rasterised with
  `@resvg/resvg-js`. No text in it, so no fonts.
- `app/pages/books/[slug].vue`, `app/composables/useBook.ts`,
  `app/components/BookKin.vue`, `FactSelect.vue`, `BookFacts.vue` (the
  details), `app/lib/kin.ts` (which facts, their wording, which books share
  them): the book page. `useBook()` works from every book but returns only
  one page's worth, so payloads stay small; the cards over the dots come
  from `/shelf.json` (`server/routes/shelf.json.ts`), fetched once after
  mount. Both order the dots with `shelf()`, so indexes match. A new shareable
  field gets an entry in `traits()`. The `books` collection is type `page`,
  which parses the review into `body`. `bookRoutes()` in `nuxt.config.ts`
  prerenders every book, since the crawler sees only the tab and year
  `/books` opens on. `/books` itself is `app/pages/books/index.vue`.
  `app/lib/review.ts` is the year in review, not book reviews.
- `app/pages/[year].vue`, `app/lib/review.ts`, `app/components/ReviewBooks.vue`:
  the year in review. The rules for each section are in `review.ts`.
- `scripts/hardcover.ts`: the Hardcover client and YAML helpers that
  `bibliography.ts` and `series.ts` share.
- `app/lib/shape.ts`: bins for length, days to finish and age when read.
- `app/composables/useLedger.ts`: fetches the books and restores null
  booleans (see Gotchas). It also reads the build date, which stands in for
  "today".
- `app/components/ledger/*`: one component per dashboard page, each
  rendering a `<DashPage>`.
- `app/components/ScrollDots.vue`: home's section dots. It finds
  `main section[id]` after mount (each `<DashPage>` sets its `id`; titled by its h1 or h2) and
  marks the one crossing the viewport's middle, so a new page needs no
  registration.
- `app/components/Dot*.vue`, `BookDot.vue`: the dot grid and dot charts.
  `PlaceMap.vue` draws the map with d3-geo + topojson-client.
- `app/composables/useSearch.ts`, `app/components/SiteSearch.vue`,
  `app/lib/search.ts`: search. Shared state (`open`, `query`, `picked`);
  `<DotGrid>` fades and pins from it, `books.vue` filters from it.
  `SEARCH_PATHS` lists the pages that show the button. `<SiteSearch>`
  reads the books with `useLedgerBooks()` (the page's `useLedger` data,
  no await).
- `app/composables/useBookCard.ts`: the popup behavior (hover delay, click
  to pin, swap while open) as `usePopupCard<T>()`; `useBookCard()` is it for
  a `Book`. `<BookCardPopover>` and `<PlaceCardPopover>` render it.
- `public/geo/`: us-atlas@3.0.1 / world-atlas@2.0.2 outlines. Biome ignores them.
- `prototypes/`: the design rounds; 11-dots.html is the approved one. Biome ignores it.

## Gotchas

- **Nulls become `false`:** Nuxt Content decodes BOOLEAN columns with
  `Boolean(v)`, so null or missing `white_male_author` / `audible` /
  `author_poc` / `author_indigenous` / `author_lgbtq` / `debut` /
  `challenged` come back
  as `false`. `useLedger` (`fetchBooks`, which `useBook` uses too) and
  `server/utils/books.ts` fix this. Don't query the collection anywhere
  else without the same fix.
- **Field pages set the body class:** `/` paints the field
  with `useHead({ bodyAttrs: ... })`, so overscroll stays on the field.
- **Cover dither inks:** `DitherFilters.vue` floods `--page-ink-*` /
  `--page-ground-*` (named per theme, since the filter can't read a theme
  block). Change a page ink there, in `main.css`, not in the filter.
- **Runtime config before the await:** `useRuntimeConfig()` must run before
  the `await` in an async composable.
- **Maps load on the client:** `<PlaceMap>` fetches `public/geo/` after mount,
  so SSR renders an empty map. A dev server started before `public/`
  existed won't serve it; restart it.
- **Field palette:** `--field` reads `--field-light` / `--field-dark`, which
  `[data-palette]` on <html> swaps (ids in `app/lib/palette.ts`, cycled by
  the nav menu's "Cycle theme", kept in localStorage as `books-palette`; the
  default, `DEFAULT_PALETTE`, is forest and has no attribute). An
  inline head script (`PALETTE_BOOT`, nuxt.config) sets it before paint.
  The page surface follows: every page token is `oklch(from --field-* …)`
  at a fixed lightness, chroma scaled from the field's, so blue matches the
  prototype and contrast holds in every palette. Low-chroma palettes (teal,
  forest, slate, ink) give a near-grey page.
- **Map outline on top:** the hovered or pinned region's outline is a
  separate path drawn after every region. A stroke on the region's own path
  is covered by neighbors painted later.
- **Per-viewer state:** the map view (`books-map`) is kept in localStorage
  via `usePersisted` and read after mount, so SSR renders the default.

## Decisions

- **Street files are quantized JSON (2026-12-01).** Each street is
  projected (Web Mercator, `app/lib/mercator.ts`) onto the 960×600 map
  and stored as integer steps of a quarter pixel, `[x0, y0, dx1, dy1, …]`,
  drawn as a relative SVG path. About half the gzip size of plain
  longitude / latitude JSON (San Diego 168 → 78 KB), the rounding stays
  under a pixel at any width the page reaches, and the city view needs no
  d3. Parquet was considered and rejected: it suits tables, not lines, it
  needs a reader in the browser, and it wouldn't beat this once
  compressed. If continuous zoom ever comes back, raise `SCALE` in
  `scripts/quantize.ts` to 8 (about 10–15% bigger).

## Open questions for the owner (ask before changing)

1. Should `vite.optimizeDeps.include` list the packages Nuxt flags during
   `npm run dev`?

## Next (not yet scheduled)

- Book card: show `awards`, and small flags for debut, challenged, and
  author died before it was read (any `author_died` year < the
  `finished_at` year). The fields are loaded (`useLedger` FIELDS) but not
  shown yet.

- In `~/dev/sandbox/web/gritts.dev`, replace `/books` with a link or redirect
  to books.gritts.net and delete its `content/books/`. This is a separate
  change.
