---
name: books-ui
description: Build or modify books.gritts.net UI — pages, components, charts, layout, styling, copy. Use whenever adding a page, panel, chart or component, restyling existing UI, writing user-facing strings, choosing a surface, mark or color, or touching tokens. Fires on "build a page for X", "add a chart for Y", "show the books/goal", "style this", "/books-ui", and on edits under `app/pages/`, `app/components/`, `app/layouts/` or `app/assets/css/main.css`.
---

# books-ui

books.gritts.net is a **reading ledger**: one person's books read and to read,
rendered from the frontmatter of `content/books/`. The look was
approved as `prototypes/11-dots.html` (2026-11-21): a flat field (forest by default), white
ink, every book a dot. This is the rulebook; `/styleguide` is the living
visual reference. **Prefer the styleguide over re-deriving styles.**

## The three anchors

1. **Every book is a dot.** One mark carries the whole site: solid for
   everyone else, a ring for a white man, a small pip for untagged
   (`<BookDot>`). On the home grid and the dashboard's dot charts, a lens
   can swap the field behind solid / ring / pip (see Dot lenses). Charts are arrangements of dots, one
   per book, never bars, lines or areas. Pointing at a dot names the book.
2. **Quiet, with air.** One chart per dashboard page, a full screen of field
   around it. Home is the dots, the title and one line under it ("One dot for
   every book I've read, newest first, 2026–2011."), a link after the legend to the first chart (from `sm` up)
   ("2026 by the numbers" with a down arrow) and the legend with its lens picker: no other copy.
   The dashboard follows the grid on the same page, one chart per section. No
   cards, shadows, gradients, textures or illustration; no skeuomorphism.
3. **Measured.** Ratings are the owner's **1–8 scale**, always shown as `/8`
   or eight circles, never stars or rescaled. The one exception is the
   rating chart's column labels, bare `1` to `8`, because its caption states
   the scale. Every figure in prose carries
   its unit (`310 pages`, `23 books`). Every frontmatter field is public,
   including `white_male_author`, to-read and abandoned, and so is a book's
   review (the markdown under its frontmatter). Vault notes never are.

If a choice fights an anchor, raise it in chat before building.

## Surfaces

Two, and a page uses one:

| Surface | Where | How |
|---|---|---|
| **Field** | `/`, `/books/<slug>` | `useHead({ bodyAttrs: { class: 'bg-field text-field-foreground' } })`. White ink; every line, dot and focus ring is `currentColor`. |
| **Page** | `/books`, `/styleguide` | The body default: `bg-background text-foreground`. A pale tint of the field with ink in the same hue, desaturated, so it blends with the ground. Derived from `--field-light` / `--field-dark`, so it follows the palette. |

Components draw in `currentColor` (`border-current`, `bg-current`) so they
work on either surface. Reach for a named token only for what the page
surface needs beyond its ink: `border-rule` (row hairlines), `border-border`
(strong rule), `bg-muted` (cover placeholder), `text-muted-foreground`
(counts beside labels).

## Tokens

Defined in `app/assets/css/main.css` (oklch, both themes, mapped through
`@theme inline`). Light and dark follow the system; `data-theme` forces a
subtree. **Never** raw palette (`bg-blue-600`), arbitrary values
(`text-[11px]`, `w-[112px]`) or arbitrary variants (`aria-[x=y]:…`). SVG
attributes and CSS-var `style` (`--cols`, `--per-row`, `--i`) are the only
exceptions. **Never `dark:`**: tokens carry both themes.

| Token | Use |
|---|---|
| `bg-field`, `text-field-foreground` | The field surface. |
| `bg-background`, `text-foreground` | The page surface and its ink. |
| `--page-ground-*`, `--page-ink-*` | The page's ground and ink per theme (`-light`, `-dark`), for the cover dither only. Not utilities. |
| `text-muted-foreground` | Counts beside tab labels. Not for titles. |
| `bg-muted` | Cover placeholder. |
| `border-border` | Table top and header rule. |
| `border-rule` | Hairline between book rows. Also `faint`; never text. |

Custom utilities (in `main.css`): `border-dot` (a dot's 1.5px outline),
`--dot` / `--dot-gap` (the one dot size, on `:root`), `w-dot-grid` + `dot-grid` (the home grid), `w-stack` (a dot
column, `--per-row` wide), `dot-delay` + `animate-dot-in` (the home
entrance), `faded` (a home dot search leaves out, `--faded` 20%), `animate-reading` (the entrance, then a 3s opacity pulse, for a
book being read on the home grid; always `motion-safe:`), `grid-cols-book` (a book row, columns from a 56rem
container),
`filter-dither` (covers), `review` (a review's rendered markdown). A new color or size is **promoted in `main.css`
first** (`:root`, both dark blocks, `@theme inline`), added to
`/styleguide`, then used. A page color is derived from the field
(`oklch(from var(--field-light) L calc(c * k) h)`), never a fixed hue, so it
follows the palette.

## Typography

One family: **Outfit** (`font-sans`), light (300) by default. Display sizes
are extralight (200); a book title is 400; emphasis is 500. Never bold.

| Token | Size | For |
|---|---|---|
| `text-title` | 40–88px, 200 | Page and dashboard titles. |
| `text-figure` | 52–120px, 200 | The year in numbers. |
| `text-lede` | 22–32px, 300 | The year in a sentence, `tabular-nums`. |
| `text-lede-figure` | 26–38px, 300 | Its figures and the year, underlined 2px. |
| `text-verdict` | 30–56px, 200 | Empty chart messages. |
| `text-heading` | 17px, 400 | A book's title in a row. |
| *(none)* | 16px | Prose. Write no size class. |
| `text-sm` | 14px | Captions, year filter, dates and pages in rows. |
| `text-meta` | 13px | Authors, column heads, chart labels, tags. |
| `text-xs` | 12px | `6/8` after rating circles, the audiobook chip. |

**Sentence case everywhere**; no uppercase, no tracked eyebrows, no mono.
Dates read `20 Nov 2026` (`longDate`). Numbers are `tabular-nums`. Book
titles and author names exactly as `content/books/` spells them.

## Spacing

The book page (`/books/<slug>`) uses one doubling scale, so a gap says how
related two things are. Use only these steps there; other pages predate it.

| Gap | Between |
|---|---|
| 4px (`1`) | A label and its value. |
| 8px (`2`) | Lines of one thing: title, byline, dates; a review prompt and its text. |
| 16px (`4`) | A heading and its content; paragraphs; rows of a list. |
| 32px (`8`) | Parts of a section (sentence, dots, key; review prompts), columns, a rule and what follows it. |
| 64px (`16`) | Sections, and the page's top and bottom. |

## Primitives: use these, don't hand-roll

| Need | Use |
|---|---|
| Page links | `<SiteNav>` (in the layout; Home, search on `/` and `/books`, then a menu: Books, Authors, Series, Bookstores, Cycle theme) |
| Search | `<SiteSearch>` (opened by `<SiteNav>` or `/`; state in `useSearch()`; non-matching home dots get `faded`) |
| A book as a mark | `<BookDot :value="white_male_author" size>` (`grid`, `md`, `sm`), or `:tag` from a lens |
| The home grid | `<DotGrid :books>` |
| The dot key + lens picker | `<DotLegend>` (home legend; `<DashPage legend>` puts the picker beside the year filter, the key below) |
| The lens itself | `useLens()` (shared, kept as `books-lens`); `<LensSelect v-model>` inside `<DotLegend>` |
| A dashboard page | `<DashPage id title caption :years v-model:year legend?>`; one chart in the slot |
| Section dots | `<ScrollDots>` (once, on `/`; finds the grid's section and every `<DashPage>` itself; up / down chevrons step a section) |
| Dot columns | `<DotColumns :columns :per-row>` |
| Dot rows | `<DotRows :rows>` (`ordered` keeps the given order and rings unread books: a bibliography or series) |
| A map of where books were set | `<PlaceMap :books :view>` (`us`, `world`) |
| A map region's books | `<PlaceCard>` in `<PlaceCardPopover>` (`<PlaceMap>` does this itself) |
| A hovered book in words | `<BookCaption :book>` (a `DashPage` caption does this itself) |
| Figures | `<StatTile value suffix label>` in `<StatGrid>` (on `/styleguide` only; "By the numbers" is a sentence) |
| Year scope | `<YearFilter v-model :years>` (`surface="page"` on the page surface) |
| Tabs, a sort switch | `<SegmentedControl v-model :options label>` |
| A list of books | `<BookTable :books :status>` |
| Cover | `<BookCover :src :title size>` (circle, dithered, initials fallback; `md` row, `lg` card, `xl` book page) |
| A book's related books over the dots | `<BookKin :page>` (picked with `<FactSelect>`, facts from `app/lib/kin.ts`; fixed white-men key, no lens picker) |
| A book's details | `<BookFacts :facts>` (small label over value, in columns, on the field; `column` for one narrow column beside a review; null reads "Not recorded") |
| A link to a book's page | `bookPath(book)` (null for an unread placeholder), `prefetch-on="interaction"` in lists |
| Rating | `<RatingBadge :rating>` (eight circles + `6/8`) |
| Author tag | `<AuthorTag :value>` (dot + words) |
| Chip | `<Badge>` (one weight: hairline pill) |
| Nothing to show | `<EmptyState title>` + prose slot |

A dashboard chart is a `components/ledger/*` component that renders a
`<DashPage>` and passes `v-model:year` through. Each `<DashPage>` is a
snap point and gets a dot in `<ScrollDots>` from its `id` and title, so a
new page needs nothing else. The section dots and `<StoreMap>`'s store and city dots are the only
non-book dots: solid, never a ring or pip (section dots show current by
opacity and size; a store dot opens a `<PlaceCard>` of its books). Dots inside `<DotColumns>` /
`<DotRows>` set the page's hovered book via `useHoverBook()`;
the caption shows it, and the chart's `role="img"` aria-label states the
count. A shaded region on `<PlaceMap>` opens a `<PlaceCard>` (its books,
same popup rules as the book card, via `usePopupCard`); its counts also
live in the aria-label. No other tooltips.

## Signature elements: restraint is the rule

- **The dot code.** Solid / ring / pip is the only color statement: the
  goal is read by eye as more solid than ring. Don't spend a fill or a ring
  on anything that isn't a book's author tag or a lens.
- **Dot lenses.** `<DotLegend>`'s `<LensSelect>` (a select styled like the year
  filter, lenses listed alphabetically) picks what the dots read, on home and every
  dashboard page that sets `legend` (the dot charts; not Numbers or the
  map). One lens for the whole site, from `useLens()`, defined in
  `app/lib/lens.ts`: White men (the default), Gender
  (`author_gender`, any author not a man), Authors of color (`author_poc`), Translated (`original_language` not English), American
  (`author_country` includes United States). Solid is always the side away
  from the default (everyone else, woman or nonbinary, person of color, translated, not
  American); a missing field is the pip, labelled "Not recorded". The
  legend and the grid's aria-label follow the lens. The goal page doesn't:
  it reads each year's own goal lens (`content/goals.yml`, no picker,
  `<DashPage :legend-labels>`), its rows are that lens's three groups, and
  its caption ends with solid minus ring (`+14 books`, `−3 books`); it has
  no verdict line. Under "All" it is one row per year with a goal. The
  book card and table stay on `white_male_author`. A new lens is
  one entry in `LENSES`, nothing else.
- **The home grid.** Every finished book, newest first, about 3:1, reflowing
  on a phone, after the books being read (`status: reading`), which keep
  their lens fill and pulse slowly. The title's count is finished books
  only. One entrance animation and that pulse (`motion-safe:` only),
  nothing else moves; the book card says "Reading since …".
- **Dithered covers.** Two inks, the page's foreground and background
  (`filter-dither`, following the palette), or white over the card color
  on the field (`ink="field"`).
- **A quiet header.** Home is the one plain link outside; the search
  button and the hamburger menu follow, the only icons there. In the menu,
  page links are plain words (current page medium weight), then "Cycle
  theme", the only item with an icon.

## Charts

No chart library; dots in flex layouts. Group with the functions in
`app/lib/ledger.ts` (the panel math, ported from the private ledger; **don't
change it** without the owner). Order dots oldest finish first
(`byFinishAsc`). Counts over a column are its label (the dots are the unit);
the aria-label carries the words. A page's caption states the scale and
what's left out (`34 books unrated, not shown.`).

## Before you ship: checklist

- [ ] The page picks a surface; field pages set the body class.
- [ ] No raw palette, arbitrary values or variants, no `dark:`.
- [ ] Every book shown as a mark is a `<BookDot>`; ratings as `/8` (chart axis excepted).
- [ ] Sentence case; no uppercase, no mono; prose has no size class.
- [ ] One chart per dashboard page; caption states scale and omissions.
- [ ] Null fields render as untagged / not recorded / `–`, never vanish.
- [ ] Any new token is in `main.css` (both themes) and on `/styleguide`.
- [ ] Checked in both themes; `npm run lint` and `npm run generate` pass.

## Anti-patterns

- Stars or rescaled ratings.
- Bars, lines, areas or pies: every book is a dot. The one exception is
  `<PlaceMap>`: regions shaded with the ink at an opacity by count, empty
  regions at 10%, every region stroked 1.5px in `field` as a gap, a legend
  of opacity dots. No other color ramp.
- Text on the home page beyond its one static line.
- A second chart on a dashboard page, or a different color per page.
- Cards, shadows, gradients, textures, skeuomorphic touches.
- Uppercase eyebrows, monospace labels, meta joined with middle dots.
- Hiding to-read, abandoned or the author tag.

## Canonical references

- `/styleguide` (`app/pages/styleguide.vue`): every token and primitive,
  both themes, both surfaces. **Read first.**
- `prototypes/11-dots.html`: the approved prototype.
- `app/assets/css/main.css`: tokens, type scale, utilities.
- `app/lib/book.ts` (the `Book` shape, `RATING_MAX`, tag labels),
  `app/lib/derive.ts` (derived fields, sort helpers), `app/lib/format.ts`
  (`plural`, `longDate`, `authorList`), `app/lib/ledger.ts` (panel math).
