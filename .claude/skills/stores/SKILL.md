---
name: stores
description: Add an independent bookstore, or a new trip to one, on /bookstores — write content/stores/<slug>.yml with the store's address and coordinates from OpenStreetMap (Nominatim) and the books bought, matched to books in content/books/, then fetch the city's streets with scripts/streets.ts if needed. Use on "/stores", "add a bookstore", "I bought <book> at <store>", "add a trip to <store>", or when fixing an existing content/stores/*.yml.
---

# stores

`/bookstores` shows one `<DotRows>` row per independent bookstore, books in the
order bought, unread ones as dotted rings, and `<StoreMap>`: US states with
a dot per city, then a city's streets with a dot per store. Each store is a
hand-kept `content/stores/<slug>.yml` (the `stores` collection in
`content.config.ts`, merged with the books in `app/lib/stores.ts` through
`fillTracked` in `app/lib/tracked.ts`). `content/stores/verbatim-books.yml`
holds the format comment; every other file starts with
`# See verbatim-books.yml for the format.`

## Rules

- **Independent bookstores only.** No chains, no online shops. If unsure,
  ask.
- **Show before writing.** Show the owner the YAML (or the trip being added)
  and where each value came from. Write it only on a yes.
- **Don't edit books from here.** If a title differs from the book's,
  add `slug:` to the book; don't rename anything.
- **One Nominatim request per lookup, one Overpass request per streets run.**
  Send a generic User-Agent (`books-site-geocoder`), never the owner's name
  or email.
- Price isn't tracked. Don't add it.
- Don't commit unless asked.

## Steps

1. **Existing store?** `ls content/stores/`. If the store is there, add a
   trip (or add books to a trip with the same date) and skip to step 5.
   Trips go oldest first, newest last.
2. **Books.** Find each one in `content/books/`:
   `grep -il "<title words>" content/books/*.md | xargs grep -E '^(title|slug|author|status|started_at):'`.
   Copy `title` and `author` exactly as the book has them. A book not in
   `content/books/` is fine: it shows as unread. Don't add `slug:` unless the title
   wouldn't match on its own (`fillTracked` ignores case, punctuation and a
   leading "The").
3. **Date.** Use the purchase date if the owner gives one. If not, ask, or
   follow what they said (for example "when I started whichever came first"
   means the earliest `started_at` of those books).
4. **Store.** Get `name`, `url`, `city` ("Las Vegas, NV", the same spelling
   as other stores in that city), `address` (in the form "519 S 6th St, Las
   Vegas, NV 89101") and `lat` / `lng` (WGS84, 5 decimals) from Nominatim:
   `curl -s -A "books-site-geocoder" "https://nominatim.openstreetmap.org/search?q=<name>,+<city>&format=json&limit=3"`.
   Try the name with and without "The" or an apostrophe if nothing comes
   back. Pick the result with `"class":"shop","type":"books"`. Check the
   address against the store's site if it shows one. If they differ or the
   store isn't in OSM, geocode the site's street address instead and tell
   the owner. The slug is the kebab-cased name ("the-writers-block").
5. **Streets.** `<StoreMap>` needs `public/geo/streets/<city-slug>.quantized.json`
   for each city dot. Cities within 40 km share one, named for the city with
   the most stores (`app/lib/metro.ts`): Chula Vista is on San Diego's map.
   Either name works in the command. Run `npm run streets -- "<city>"` when the city has no file,
   or when a new store in that city falls outside the existing box (the
   stores' extent padded 1.5 km). If you're not sure, rerun it: it rebuilds
   the box from every store in the city. Overpass often refuses (403,
   502/504). Retry up to three times, then stop and tell the owner.
6. **Check.** With the dev server running (`npm run dev`, port 8008),
   `curl -s localhost:8008/bookstores | grep -o "<store name>[^<]\{0,40\}"`
   should show the store and its book count. Read books should be solid. If
   one shows as a ring, the title didn't match: add `slug:`.

## Format

```yaml
# See verbatim-books.yml for the format.
name: The Writer's Block
url: https://www.thewritersblock.org/
city: Las Vegas, NV
address: 519 S 6th St, Las Vegas, NV 89101
lat: 36.16296
lng: -115.14295
trips:
  - date: 2025-11-07
    books:
      - { title: Convenience Store Women, author: [Sayaka Murata] }
      - { title: Pedro Paramo, author: [Juan Rulfo] }
```
