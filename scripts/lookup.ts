// Propose book frontmatter from public sources. Read-only: prints JSON,
// writes nothing. Ported from the vault's lookup.py.
//
//   npm run lookup -- "Title" "Author"
//   npm run lookup -- --isbn 9780375725760
//
// Sources, in priority order per field:
//   Hardcover GraphQL (needs HARDCOVER_TOKEN; skipped otherwise)
//   Open Library search API (no auth)
//   Wikipedia REST (exact title + author match only)
// StoryGraph has no API: a search URL is printed for a manual lookup.
//
// Every value carries its source. Places, audible, rating, dates and
// white_male_author are the owner's and are never proposed.
import { hc } from './hardcover.ts'

const UA = { 'user-agent': 'books-lookup/1.0' }

// Untyped API responses, read defensively with `?.` and `??`.
// biome-ignore lint/suspicious/noExplicitAny: loose JSON from three APIs
type Json = Record<string, any>

async function get(url: string): Promise<Json> {
	try {
		const res = await fetch(url, {
			headers: UA,
			signal: AbortSignal.timeout(20_000),
		})
		if (!res.ok) return { _error: `HTTP ${res.status}` }
		return await res.json()
	} catch (e) {
		return { _error: `${(e as Error).name}: ${(e as Error).message}` }
	}
}

const norm = (s: unknown) =>
	String(s ?? '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '')

/**
 * Prefer English-language registration groups (978-0, 978-1, 979-8); Open
 * Library lists editions in no useful order, so the first hit is often a
 * translation.
 */
function isbn13(isbns: unknown[] | null | undefined): number | null {
	const valid = (isbns ?? [])
		.map((x) => String(x).replace(/\D/g, ''))
		.filter((i) => i.length === 13 && /^97[89]/.test(i))
	const english = valid.find((i) => /^(9780|9781|9798)/.test(i))
	const pick = english ?? valid[0]
	return pick ? Number(pick) : null
}

/** An exact title match over the first hit. */
const pick = <T extends Json>(docs: T[], title: string) =>
	docs.find((d) => norm(d.title) === norm(title)) ?? docs[0]

type Result = [Json, string | null]

async function openLibrary(
	title: string,
	author: string,
	isbn: string | null,
): Promise<Result> {
	const q = new URLSearchParams(isbn ? { isbn } : { title, author })
	q.set(
		'fields',
		'key,title,author_name,first_publish_year,isbn,number_of_pages_median,cover_i,place',
	)
	q.set('limit', '5')
	const r = await get(`https://openlibrary.org/search.json?${q}`)
	const docs: Json[] = r.docs ?? []
	if (!docs.length) return [{}, r._error ?? 'no match']
	const d = pick(docs, title)
	return [
		{
			_title: d.title ?? null,
			_author: d.author_name ?? null,
			_url: `https://openlibrary.org${d.key}`,
			publication_year: d.first_publish_year ?? null,
			pages: d.number_of_pages_median ?? null,
			isbn: isbn ? Number(isbn) : isbn13(d.isbn),
			cover_image: d.cover_i
				? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
				: null,
			_places_suggested: (d.place ?? []).slice(0, 8),
		},
		null,
	]
}

async function hardcover(
	title: string,
	author: string,
	isbn: string | null,
): Promise<Result> {
	if (!process.env.HARDCOVER_TOKEN) return [{}, 'HARDCOVER_TOKEN not set']
	let hits: { document: Json }[]
	try {
		const data = await hc<{ search: { results: { hits?: unknown[] } } }>(
			`query($q: String!) { search(query: $q, query_type: "Book", per_page: 5) { results } }`,
			{ q: isbn || `${title} ${author}` },
		)
		hits = (data.search?.results?.hits ?? []) as { document: Json }[]
	} catch (e) {
		return [{}, (e as Error).message]
	}
	if (!hits.length) return [{}, 'no match']
	const d = pick(
		hits.map((h) => h.document),
		title,
	)
	return [
		{
			_title: d.title ?? null,
			_author: d.author_names ?? null,
			hardcover_id: d.slug ? `https://hardcover.app/books/${d.slug}` : null,
			pages: d.pages ?? null,
			publication_year: d.release_year ?? null,
			isbn: isbn13(d.isbns),
			cover_image: d.image?.url ?? null,
		},
		null,
	]
}

// Python's urllib.parse.quote: `/` stays as is.
const quote = (s: string) => encodeURIComponent(s).replace(/%2F/g, '/')

async function wikipedia(title: string, author: string): Promise<Result> {
	if (!title) return [{}, 'no title']
	const s = await get(
		`https://en.wikipedia.org/w/rest.php/v1/search/title?${new URLSearchParams({ q: title, limit: '8' })}`,
	)
	if (s._error) return [{}, `search failed: ${s._error}`]
	const last = author ? norm(author.trim().split(/\s+/).pop()) : ''
	for (const p of (s.pages ?? []) as Json[]) {
		// Only an article whose title is the book's (optionally "(novel)" etc.)
		// and whose summary names the author's surname.
		const base = String(p.title).replace(/\s*\(.*\)$/, '')
		if (norm(base) !== norm(title)) continue
		const summ = await get(
			`https://en.wikipedia.org/api/rest_v1/page/summary/${quote(p.key)}`,
		)
		if (summ._error) return [{}, `summary failed: ${summ._error}`]
		// A disambiguation page lists the book (and so names the author) too.
		if (summ.type === 'disambiguation') continue
		// So does an adaptation: skip films, shows, albums and the like.
		const kind = `${p.title} ${summ.description ?? ''}`
		if (
			/\b(film|movie|tv|television|album|song|opera|play|musical|video game)\b/i.test(
				kind,
			)
		)
			continue
		const text = norm(`${summ.description ?? ''} ${summ.extract ?? ''}`)
		if (last && !text.includes(last)) continue
		return [
			{
				wikipedia: `https://en.wikipedia.org/wiki/${p.key}`,
				cover_image: summ.originalimage?.source ?? null,
			},
			null,
		]
	}
	return [{}, 'no exact title+author match (consider `wikipedia: "none"`)']
}

const argv = process.argv.slice(2)
let isbn: string | null = null
let title = ''
let author = ''
if (argv[0] === '--isbn' && argv[1]) {
	isbn = argv[1]
} else if (argv.length >= 1 && !argv[0].startsWith('--')) {
	title = argv[0]
	author = argv[1] ?? ''
} else {
	console.error(
		'usage: npm run lookup -- "Title" "Author"\n       npm run lookup -- --isbn <isbn>',
	)
	process.exit(2)
}

const [ol, olErr] = await openLibrary(title, author, isbn)
title = title || ol._title || ''
author = author || ol._author?.[0] || ''
const [[hcv, hcErr], [wp, wpErr]] = await Promise.all([
	hardcover(title, author, isbn),
	wikipedia(title, author),
])

const FIELDS = [
	'isbn',
	'pages',
	'publication_year',
	'cover_image',
	'hardcover_id',
	'wikipedia',
]
const sources: [string, Json][] = [
	['hardcover', hcv],
	['openlibrary', ol],
	['wikipedia', wp],
]
const proposed: Json = {}
for (const f of FIELDS) {
	const hit = sources.find(([, src]) => src[f])
	if (hit) proposed[f] = { value: hit[1][f], source: hit[0] }
}
proposed.storygraph_id = {
	value: null,
	source: 'manual',
	search: `https://app.thestorygraph.com/browse?search_term=${encodeURIComponent(`${title} ${author}`.trim())}`,
}
const errors = Object.fromEntries(
	Object.entries({
		openlibrary: olErr,
		hardcover: hcErr,
		wikipedia: wpErr,
	}).filter(([, v]) => v),
)
console.log(
	JSON.stringify(
		{
			matched: {
				openlibrary: [ol._title ?? null, ol._author ?? null, ol._url ?? null],
				hardcover: [hcv._title ?? null, hcv._author ?? null],
			},
			proposed,
			places_suggested_by_openlibrary: ol._places_suggested ?? [],
			errors,
		},
		null,
		2,
	),
)
