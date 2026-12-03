// Check content/books/*.md. Read-only. Ported from the vault's lint.py, plus
// file checks.
//
//   npm run lint:books               books started or finished this year, plus `reading`
//   npm run lint:books -- --year Y   a different year
//   npm run lint:books -- --all      every book, best-effort fields too
//
// Errors (exit 1), over every file whatever the scope: a file that doesn't
// parse, keys not exactly FIELDS in order, filename not `<slug>.md`, a
// duplicate slug, a value the `books` schema (shared/book-schema.ts) rejects.
//
// Warnings (exit 0):
//   author spellings that match ignoring case, dots and spaces but differ
//   (every file);
//   gaps, in scope only, by tier (see the `book` skill):
//     required     must be filled on every logged book
//     best-effort  in (parentheses), --all only; `wikipedia: "none"` records
//                  "checked, no article" and counts as filled, as does
//                  `copies: []` (owns none)
//     user-only    status, dates, rating: only rating on a finished book
//   and every `City, ST` place needs its state listed too.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { bookSchema } from '../shared/book-schema.ts'
import { type BookData, FIELDS, type Field, readBook } from './books.ts'

const DIR = join(import.meta.dirname, '..', 'content', 'books')

const REQUIRED: Field[] = [
	'author',
	'genre',
	'pages',
	'publication_year',
	'isbn',
	'cover_image',
	'audible',
	'white_male_author',
	'status',
]
const BEST_EFFORT: Field[] = [
	'wikipedia',
	'places',
	'hardcover_id',
	'storygraph_id',
	'author_indigenous',
	'author_lgbtq',
	'debut',
	'challenged',
	'copies',
]
/** Fields only known once the book is read: not flagged for these statuses. */
const NOT_YET: Record<string, Field[]> = {
	'to-read': ['audible', 'copies'],
}

const STATES: Record<string, string> = {
	AL: 'Alabama',
	AK: 'Alaska',
	AZ: 'Arizona',
	AR: 'Arkansas',
	CA: 'California',
	CO: 'Colorado',
	CT: 'Connecticut',
	DE: 'Delaware',
	FL: 'Florida',
	GA: 'Georgia',
	HI: 'Hawaii',
	ID: 'Idaho',
	IL: 'Illinois',
	IN: 'Indiana',
	IA: 'Iowa',
	KS: 'Kansas',
	KY: 'Kentucky',
	LA: 'Louisiana',
	ME: 'Maine',
	MD: 'Maryland',
	MA: 'Massachusetts',
	MI: 'Michigan',
	MN: 'Minnesota',
	MS: 'Mississippi',
	MO: 'Missouri',
	MT: 'Montana',
	NE: 'Nebraska',
	NV: 'Nevada',
	NH: 'New Hampshire',
	NJ: 'New Jersey',
	NM: 'New Mexico',
	NY: 'New York',
	NC: 'North Carolina',
	ND: 'North Dakota',
	OH: 'Ohio',
	OK: 'Oklahoma',
	OR: 'Oregon',
	PA: 'Pennsylvania',
	RI: 'Rhode Island',
	SC: 'South Carolina',
	SD: 'South Dakota',
	TN: 'Tennessee',
	TX: 'Texas',
	UT: 'Utah',
	VT: 'Vermont',
	VA: 'Virginia',
	WA: 'Washington',
	WV: 'West Virginia',
	WI: 'Wisconsin',
	WY: 'Wyoming',
	DC: 'District of Columbia',
}

const empty = (v: unknown) =>
	v == null || v === '' || (Array.isArray(v) && v.length === 0)
/** Fields where `[]` is an answer ("owns none"), so only null is a gap. */
const EMPTY_LIST_OK = new Set<Field>(['copies'])
const gap = (d: BookData, f: Field) =>
	EMPTY_LIST_OK.has(f) ? d[f] == null : empty(d[f])

function placeIssues(places: unknown): string[] {
	if (!Array.isArray(places)) return []
	const names = places.map(String)
	const out: string[] = []
	for (const n of names) {
		const st = n.match(/^.+, ([A-Z]{2})$/)?.[1]
		if (st && STATES[st] && !names.includes(STATES[st]))
			out.push(`place "${n}" missing "${STATES[st]}"`)
	}
	return out
}

function gaps(d: BookData, all: boolean): string[] {
	const skip = new Set(NOT_YET[String(d.status)] ?? [])
	const out: string[] = REQUIRED.filter((f) => !skip.has(f) && gap(d, f))
	if (d.finished_at && d.status === 'read' && empty(d.rating))
		out.push('rating')
	if (all)
		out.push(
			...BEST_EFFORT.filter((f) => !skip.has(f) && gap(d, f)).map(
				(f) => `(${f})`,
			),
		)
	out.push(...placeIssues(d.places))
	return out
}

// --- args
const argv = process.argv.slice(2)
const all = argv.includes('--all')
let year = String(new Date().getFullYear())
const yi = argv.indexOf('--year')
if (yi >= 0) {
	year = argv[yi + 1] ?? ''
	if (!/^\d{4}$/.test(year)) {
		console.error('usage: npm run lint:books -- [--all] [--year YYYY]')
		process.exit(2)
	}
}

// --- every file
const errors: string[] = []
const books: { name: string; data: BookData }[] = []
const files = readdirSync(DIR)
	.filter((f) => f.endsWith('.md'))
	.sort()
const expected = FIELDS.join(',')
for (const file of files) {
	const name = file.slice(0, -3)
	let data: BookData
	try {
		data = readBook(join(DIR, file)).data
	} catch (e) {
		errors.push(
			`${name}: ${(e as Error).message.replace(`${join(DIR, file)}: `, '')}`,
		)
		continue
	}
	books.push({ name, data })
	const keys = Object.keys(data)
	if (keys.join(',') !== expected) {
		const missing = FIELDS.filter((k) => !keys.includes(k))
		const extra = keys.filter((k) => !(FIELDS as readonly string[]).includes(k))
		const parts = [
			missing.length && `missing ${missing.join(', ')}`,
			extra.length && `unknown ${extra.join(', ')}`,
			!missing.length && !extra.length && 'out of order (npm run books:fmt)',
		].filter(Boolean)
		errors.push(`${name}: keys ${parts.join('; ')}`)
	}
	if (data.slug !== name)
		errors.push(`${name}: slug is ${JSON.stringify(data.slug)}`)
	const parsed = bookSchema.safeParse(data)
	if (!parsed.success)
		for (const i of parsed.error.issues)
			errors.push(`${name}: ${i.path.join('.') || '(root)'}: ${i.message}`)
}

const bySlug = new Map<string, string[]>()
for (const { name, data } of books) {
	const s = String(data.slug)
	bySlug.set(s, [...(bySlug.get(s) ?? []), name])
}
for (const [s, names] of bySlug)
	if (names.length > 1) errors.push(`duplicate slug ${s}: ${names.join(', ')}`)

// --- warnings
const warnings: string[] = []
const spellings = new Map<string, Map<string, string[]>>()
for (const { name, data } of books) {
	if (!Array.isArray(data.author)) continue
	for (const a of data.author.map(String)) {
		const k = a.toLowerCase().replace(/[.\s]/g, '')
		const forms = spellings.get(k) ?? new Map<string, string[]>()
		forms.set(a, [...(forms.get(a) ?? []), name])
		spellings.set(k, forms)
	}
}
for (const forms of spellings.values()) {
	if (forms.size < 2) continue
	const list = [...forms]
		.sort((a, b) => b[1].length - a[1].length)
		.map(([a, names]) =>
			names.length > 3
				? `"${a}" (${names.length})`
				: `"${a}" (${names.join(', ')})`,
		)
	warnings.push(`author spelled ${list.join(' vs ')}`)
}

const rows: [string, string[]][] = []
for (const { name, data } of books) {
	const inYear = [data.started_at, data.finished_at].some(
		(d) => String(d ?? '').slice(0, 4) === year,
	)
	if (!(all || inYear || data.status === 'reading')) continue
	const g = gaps(data, all)
	if (g.length) rows.push([name, g])
}

// --- report
const scope = all ? 'all books' : `${year} and reading`
if (errors.length) {
	console.log(`errors (${errors.length})`)
	for (const e of errors) console.log(`  ${e}`)
	console.log()
}
if (warnings.length) {
	console.log(`authors (${warnings.length})`)
	for (const w of warnings) console.log(`  ${w}`)
	console.log()
}
if (rows.length) {
	console.log(`gaps, ${scope} (${rows.length})`)
	const w = Math.max(...rows.map(([n]) => n.length))
	for (const [n, g] of rows) console.log(`  ${n.padEnd(w)}  ${g.join(', ')}`)
	console.log()
}
console.log(
	`${files.length} files: ${errors.length} errors, ${warnings.length} author warnings, ${rows.length} incomplete (${scope})`,
)
process.exit(errors.length ? 1 : 0)
