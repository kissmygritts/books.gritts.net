// content/books/<slug>.md: one book per file, frontmatter then an optional review. Each line is
// `key: <JSON>` (YAML is a superset of JSON), keys in FIELDS order.
import { readFileSync, writeFileSync } from 'node:fs'

export const FIELDS = [
	'title',
	'slug',
	'status',
	'author',
	'series',
	'series_number',
	'genre',
	'pages',
	'publication_year',
	'isbn',
	'cover_image',
	'started_at',
	'finished_at',
	'rating',
	'audible',
	'copies',
	'places',
	'white_male_author',
	'author_gender',
	'author_poc',
	'author_country',
	'original_language',
	'author_indigenous',
	'author_lgbtq',
	'author_died',
	'debut',
	'awards',
	'challenged',
	'wikipedia',
	'hardcover_id',
	'storygraph_id',
] as const

export type Field = (typeof FIELDS)[number]
export type Value = string | number | boolean | null | Value[]
export type BookData = Record<string, Value>

export interface BookFile {
	data: BookData
	/** Anything after the closing `---`, kept as is. */
	body: string
}

/** Parse `key: <JSON>` frontmatter lines; throws naming the file and line. */
export function parseBook(text: string, path = '<text>'): BookFile {
	const m = text.match(/^---\n([\s\S]*?)\n?---\n?([\s\S]*)$/)
	if (!m) throw new Error(`${path}: no frontmatter`)
	const data: BookData = {}
	for (const line of m[1].split('\n')) {
		if (!line.trim()) continue
		const i = line.indexOf(':')
		if (i < 1) throw new Error(`${path}: not a key: ${line}`)
		const key = line.slice(0, i)
		if (key in data) throw new Error(`${path}: duplicate key ${key}`)
		try {
			data[key] = JSON.parse(line.slice(i + 1))
		} catch {
			throw new Error(`${path}: ${key} is not JSON: ${line}`)
		}
	}
	return { data, body: m[2] }
}

/** Serialize in FIELDS order, then any other keys in their own order. */
export function renderBook({ data, body }: BookFile): string {
	const keys = [
		...FIELDS.filter((k) => k in data),
		...Object.keys(data).filter(
			(k) => !(FIELDS as readonly string[]).includes(k),
		),
	]
	const lines = keys.map((k) => `${k}: ${JSON.stringify(data[k])}`)
	return `---\n${lines.join('\n')}\n---\n${body}`
}

export function readBook(path: string): BookFile {
	return parseBook(readFileSync(path, 'utf8'), path)
}

export function writeBook(path: string, book: BookFile): void {
	writeFileSync(path, renderBook(book))
}

/**
 * A title's slug, exactly as the vault's sync-site.ts made it (from the note's
 * filename, which was the title): accents stripped, `&` as "and", every other
 * run of non-alphanumerics a hyphen.
 */
export function slugify(title: string): string {
	return title
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
}
