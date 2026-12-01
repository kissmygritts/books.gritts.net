---
name: series
description: Track a whole series on /series — draft content/series/<slug>.yml from Hardcover with scripts/series.ts, then clean the noise (novellas at fractional positions, omnibus editions, translations, duplicate editions, sub-series, wrong positions or years) against Wikipedia before writing it. Use on "/series <name>", "track <series>", "add the <series> volumes", "I want to finish <series>", or when fixing an existing content/series/*.yml.
---

# series

A tracked series' row on `/series` shows every volume in position order,
unread ones as dotted rings, "N of M books read". The list is a hand-kept
`content/series/<slug>.yml` (the `series` collection in
`content.config.ts`, merged with vault books in `app/lib/series.ts` through
`fillTracked` in `app/lib/tracked.ts`). Hardcover drafts it; Wikipedia
corrects it; the owner approves it. `content/series/the-expanse.yml` is the
worked example.

## Rules

- **Two Hardcover requests per script run, 60 an hour allowed.** Run the
  script once per series. Never loop it, never re-run it to "see the output
  again": reuse what it printed.
- **Never print or echo `HARDCOVER_TOKEN`.** The script reads it from
  `.env` via `node --env-file`.
- **Show before writing.** Show the owner the script's raw draft, then the
  cleaned file, then a list of every change and why. Write it only on a yes.
- **Never touch the vault.** If a vault book's title differs or it isn't
  tagged with the series, add `slug:` to the entry; don't rename anything.
- **Main volumes only.** Whole-number positions count toward M. Novellas
  and short stories (fractional positions) stay in the file commented out,
  so the owner can uncomment one to count it.
- Don't commit unless asked.

## Steps

1. **Name.** The YAML `name` is the series exactly as the vault spells it in
   `series:`, suffix and all ("Red Rising (series)"); it's the join key.
   The page drops " (series)" for display. Check with
   `grep -h '^series:' content/books/*.md | sort | uniq -c`.
2. **Draft.** `npm run -s series -- "<vault name>"`. Don't pass `--write`:
   you clean the draft first. The script drops the "(series)" suffix and
   tries with and without "The"; if several Hardcover series share the
   name it takes the one with the most primary books and lists the rest.
   If none matches, say so and stop (or draft from Wikipedia alone,
   flagging it, if the owner wants).
3. **Reference.** Fetch the series' English Wikipedia article (or the
   author's bibliography section) with the `web-fetch` agent. It's the
   authority for what counts, the order and first-publication years.
4. **Clean.** Build the file from the draft plus the reference:
   - **One entry per position.** The draft keeps the most-read English
     edition and lists the others as `# also at` comments: delete those.
     A title with an edition suffix ("Book Two of the Expanse series") is
     the same book.
   - **Short titles**, as published: drop series prefixes and subtitles
     ("Star Wars: The High Republic: Light of the Jedi" → Light of the Jedi).
   - **Positions and years from the reference.** Hardcover's fractional
     positions are often wrong; use the reference's order for the
     commented novellas. Years are first publication.
   - **Drop omnibus and compilations** (the script skips those Hardcover
     flags; catch the rest by title: "Books 1–3", "Collection").
   - **Recover missing volumes** the script skipped as not English or that
     Hardcover lacks, with no `hardcover:` id when there's no English
     edition.
   - **Sub-series.** If Hardcover's series is really a sub-series or a
     larger umbrella than the vault's tag, follow the vault's grouping and
     say so in the header. Multi-author series (The High Republic) work the
     same: put `author:` on each volume, since there's no shared author.
   - **Authors as the vault spells them** (`James S.A. Corey`, not
     Hardcover's `James S. A. Corey`). Only placeholders use them.
   - **Leave out unpublished volumes**; mention them.
5. **Check against the vault.** Every vault book tagged with this series
   should match an entry: same title ignoring case, punctuation and a
   leading "The", or the same title before a subtitle when that's
   unambiguous. A vault book with no match shows at the end of the row; add
   `slug:` to its entry instead. List them with
   `grep -l '^series: .*"<vault name>"' content/books/*.md | xargs grep -h '^title:\|^slug:\|^status:\|^series_number:'`.
6. **Show** the raw draft, then the cleaned YAML, then the changes as a
   short list, and wait for the owner.
7. **Write** `content/series/<slug>.yml` (slug: the name without
   "(series)", lowercased, non-alphanumerics to `-`). Header, adjusted:

   ```yaml
   # <Series>, the <n> novels in series order. Novellas and short stories
   # are commented out; uncomment one to count it.
   # Drafted from Hardcover (scripts/series.ts) and checked against
   # Wikipedia on <yyyy-mm-dd>.
   # Each title is matched to a vault book in this series, ignoring case,
   # punctuation and a leading "The"; add `slug:` when they differ.
   name: <vault name>
   author: [<Author>]
   volumes:
     - { position: 1, title: <Title>, year: <yyyy>, hardcover: <id> }
   ```

   Quote a title in double quotes only if YAML needs it.
8. **Verify.** With the dev server up (`npm run dev`, port 8008):
   `curl -s localhost:8008/series | grep -o 'aria-label="<label>[^"]*"'`
   should read `<label>: <read> of <total> books read…`. Report that line.
