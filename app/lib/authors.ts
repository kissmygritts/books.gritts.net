// The authors page: everyone read at least AUTHOR_MIN_BOOKS times, plus any
// author with a hand-kept bibliography (content/authors/*.yml).
import type { Book } from '@/lib/book'
import type { DerivedBook } from '@/lib/derive'
import { avgRating } from '@/lib/ledger'

/** The fewest books read for an author to get a row on `/authors`. */
export const AUTHOR_MIN_BOOKS = 3

export interface Bibliography {
	name: string
	books: {
		title: string
		year: number
		slug?: string | null
		hardcover?: number | null
	}[]
}

export interface AuthorGroup {
	name: string
	/** Read books, dated or not. */
	read: DerivedBook[]
	/**
	 * Tracked authors only: the whole bibliography in publication order,
	 * vault books where they match, unread placeholders (status `to-read`)
	 * where they don't. Vault books missing from the list go last.
	 */
	all?: Book[]
}

const isRead = (b: Book) => b.status === 'read'
/** Done or under way: anything else in a bibliography shows as unread. */
export const isStarted = (b: Book) =>
	b.status === 'read' || b.status === 'reading'

// Title before any subtitle ("Shadow Tag: A Novel"), so a draft's short
// title matches the vault's.
const norm = (t: string) =>
	t
		.split(/:\s/)[0]
		.toLowerCase()
		.replace(/^the\s+/, '')
		.replace(/[^a-z0-9]/g, '')

/** Merge a bibliography with the vault's books by that author, any status. */
export function fillBibliography(
	bib: Bibliography,
	books: readonly Book[],
): Book[] {
	const mine = books.filter((b) => b.author?.includes(bib.name))
	const used = new Set<string>()
	const out = bib.books.map((e): Book => {
		const hit = mine.find((b) =>
			e.slug ? b.slug === e.slug : norm(b.title) === norm(e.title),
		)
		if (hit) {
			used.add(hit.slug)
			return hit
		}
		return {
			title: e.title,
			slug: `unread:${bib.name}:${e.title}`,
			status: 'to-read',
			author: [bib.name],
			publication_year: e.year,
		}
	})
	return [...out, ...mine.filter((b) => !used.has(b.slug))]
}

/**
 * Authors read AUTHOR_MIN_BOOKS times or more, and every tracked author,
 * a co-written book under each of its authors. Most read first, then
 * higher average rating, then name.
 */
export function readAuthors(
	books: readonly DerivedBook[],
	bibliographies: readonly Bibliography[] = [],
	min = AUTHOR_MIN_BOOKS,
): AuthorGroup[] {
	const by = new Map<string, DerivedBook[]>()
	for (const b of books) {
		if (!isRead(b)) continue
		for (const a of b.author ?? []) by.set(a, [...(by.get(a) ?? []), b])
	}
	const tracked = new Map(bibliographies.map((x) => [x.name, x]))
	const names = new Set([
		...[...by].filter(([, bs]) => bs.length >= min).map(([n]) => n),
		...tracked.keys(),
	])
	return [...names]
		.map((name) => {
			const bib = tracked.get(name)
			return {
				name,
				read: by.get(name) ?? [],
				all: bib && fillBibliography(bib, books),
			}
		})
		.sort(
			(a, b) =>
				b.read.length - a.read.length ||
				(avgRating(b.read) ?? 0) - (avgRating(a.read) ?? 0) ||
				a.name.localeCompare(b.name),
		)
}
