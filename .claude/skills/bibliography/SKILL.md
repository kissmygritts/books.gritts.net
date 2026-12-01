---
name: bibliography
description: Track an author's whole bibliography on /authors — draft content/authors/<slug>.yml from Hardcover with scripts/bibliography.ts, then clean the noise (anthologies, translations, revisions, wrong years, bad young-adult tags) against Wikipedia before writing it. Use on "/bibliography <author>", "track <author>'s books", "add <author>'s bibliography", "I want to read everything by <author>", or when fixing an existing content/authors/*.yml.
---

# bibliography

A tracked author's row on `/authors` shows every book they wrote, in
publication order, unread ones as dotted rings. The list is a hand-kept
`content/authors/<slug>.yml` (the `authors` collection in
`content.config.ts`, merged with vault books in `app/lib/authors.ts`).
Hardcover drafts it; Wikipedia corrects it; the owner approves it.

## Rules

- **Two Hardcover requests per script run, 60 an hour allowed.** Run the
  script once per author. Never loop it, never re-run it to "see the output
  again": reuse what it printed.
- **Never print or echo `HARDCOVER_TOKEN`.** The script reads it from
  `.env` via `node --env-file`.
- **Show before writing.** Show the owner the script's raw draft, then the
  cleaned file with a list of every change and why. Write it only on a yes.
- **Never touch the vault.** If a vault book's title or author spelling
  differs, add `slug:` to the entry; don't rename anything.
- Don't commit unless asked.

## Steps

1. **Draft.** `npm run -s bibliography -- "<Author Name>"` (the name exactly
   as the vault spells it in `author:`; check with
   `grep -rh '^author:' content/books | grep '<Name>'`). Don't pass
   `--write`: you clean the draft first. If Hardcover has no such author,
   say so and stop.
2. **Reference.** Fetch the author's English Wikipedia article and its
   bibliography section, or a separate "<Author> bibliography" page if
   there is one (use the `web-fetch` agent). It's the authority for what
   counts and for first-publication years. If there's no usable Wikipedia
   bibliography, say so and clean from the draft alone, flagging guesses.
3. **Clean.** Build the file from the draft plus the reference:
   - **Drop what they didn't write as author.** Anthologies they appear
     in (*Growing Up Native American*), essay collections by many hands
     (*Fight of the Century*), study guides titled with the author's name,
     omnibus or excerpt collections.
   - **One entry per work.** A revision or retitled edition is the same
     work (*Antelope Woman* = *The Antelope Wife*): keep the original title
     and year.
   - **Years are first publication, from the reference.** Hardcover often
     has a reprint year (*The Master Butchers Singing Club*: 1997 on
     Hardcover, 2003 in fact; *Tales of Burning Love*, *The Blue Jay's
     Dance*).
   - **Recover missing books.** A book whose only Hardcover edition isn't
     English gets dropped by the script (*The Last Report on the Miracles
     at Little No Horse*); some aren't on Hardcover at all (*Jacklight*).
     Add every book the reference lists, with no `hardcover:` id when
     there's no English edition.
   - **Recheck commented entries.** The script comments anything Hardcover
     tags children's or young adult, and the tags misfire (*The Round
     House*, an adult novel). Uncomment adult books; delete true
     children's and YA books unless the owner wants them, and say so in the
     file's header.
   - **Leave out unpublished books** (announced for a later year than
     today); mention them so the owner can add them.
   - Keep the `hardcover:` id of the English edition with the most readers.
   - Order by year, then as the reference lists them.
4. **Check against the vault.** Every vault book by this author should
   match an entry: the title before any subtitle, ignoring case,
   punctuation and a leading "The" (`norm` in `app/lib/authors.ts`). A
   vault book with no match would show at the end of the row; add `slug:`
   to its entry instead. List the vault books with
   `grep -rl '<Name>' content/books | xargs grep -h '^title:\|^slug:\|^status:'`.
5. **Show** the raw draft, then the cleaned YAML, then the changes as a
   short list (dropped, merged, year fixed, recovered, uncommented, left
   out), and wait for the owner.
6. **Write** `content/authors/<slug>.yml` (slug: the name lowercased,
   non-alphanumerics to `-`). Use this header, adjusted:

   ```yaml
   # <Name>'s books for adults, in publication order. Children's books
   # aren't listed.
   # Drafted from Hardcover (scripts/bibliography.ts) and checked against
   # Wikipedia on <yyyy-mm-dd>. No `hardcover` id: not on Hardcover in English.
   # Each title is matched to a vault book by this author, ignoring case,
   # punctuation, a subtitle and a leading "The"; add `slug:` when they differ.
   name: <Name>
   books:
     - { title: <Title>, year: <yyyy>, hardcover: <id> }
   ```

   Titles are short (no subtitle). Quote a title in double quotes only if
   YAML needs it (a `:`, `#`, `,`, brackets or a leading quote).
7. **Verify.** With the dev server up (`npm run dev`, port 8008):
   `curl -s localhost:8008/authors | grep -o 'aria-label="<Name>[^"]*"'`
   should read `<Name>: <read> of <total> books read…`, with `<read>`
   equal to the vault's read books by them. Report that line.

`content/authors/louise-erdrich.yml` is the worked example.
