// The series page: every series with SERIES_MIN_BOOKS read books or more,
// plus any series with a hand-kept volume list (content/series/*.yml).
import type { Book } from '@/lib/book'
import type { DerivedBook } from '@/lib/derive'
import { byFinishAsc } from '@/lib/derive'
import { avgRating } from '@/lib/ledger'
import { fillTracked } from '@/lib/tracked'

/** The fewest books read for a series to get a row on `/series`. */
export const SERIES_MIN_BOOKS = 2

export interface SeriesList {
	/** The series exactly as the vault's `series` spells it. */
	name: string
	/** The authors of every volume, unless a volume says otherwise. */
	author?: string[] | null
	volumes: {
		position: number
		title: string
		year: number
		author?: string[] | null
		slug?: string | null
		hardcover?: number | null
	}[]
}

export interface SeriesGroup {
	name: string
	/** Read books, dated or not, in series order. */
	read: DerivedBook[]
	/**
	 * Tracked series only: every volume in position order, vault books where
	 * they match, unread placeholders (status `to-read`) where they don't.
	 * Vault books in the series missing from the list go last.
	 */
	all?: Book[]
	/** Tracked series only: every volume read. */
	finished?: boolean
}

/** "Red Rising (series)" → "Red Rising": the vault keeps Wikipedia's suffix. */
export const seriesLabel = (name: string) => name.replace(/\s+\(series\)$/, '')

const LAST = Number.MAX_SAFE_INTEGER
/** By `series_number`, then publication year, then finish: unnumbered books still sit in order. */
export const bySeriesOrder = (a: Book, b: Book) =>
	(a.series_number ?? LAST) - (b.series_number ?? LAST) ||
	(a.publication_year ?? LAST) - (b.publication_year ?? LAST) ||
	byFinishAsc(a, b)

const inSeries = (name: string) => (b: Book) => !!b.series?.includes(name)

/** Merge a volume list with the vault's books in that series, any status. */
export function fillSeries(list: SeriesList, books: readonly Book[]): Book[] {
	return fillTracked(
		list.volumes,
		books.filter(inSeries(list.name)).sort(bySeriesOrder),
		books,
		(v) => ({
			title: v.title,
			slug: `unread:${list.name}:${v.title}`,
			status: 'to-read',
			author: v.author ?? list.author ?? null,
			publication_year: v.year,
			series: [list.name],
			series_number: v.position,
		}),
	)
}

/**
 * Series with `min` read books or more, and every tracked series. Most
 * read first, then higher average rating, then name.
 */
export function readSeries(
	books: readonly DerivedBook[],
	lists: readonly SeriesList[] = [],
	min = SERIES_MIN_BOOKS,
): SeriesGroup[] {
	const by = new Map<string, DerivedBook[]>()
	for (const b of books) {
		if (b.status !== 'read') continue
		for (const s of b.series ?? []) by.set(s, [...(by.get(s) ?? []), b])
	}
	const tracked = new Map(lists.map((x) => [x.name, x]))
	const names = new Set([
		...[...by].filter(([, bs]) => bs.length >= min).map(([n]) => n),
		...tracked.keys(),
	])
	return [...names]
		.map((name) => {
			const list = tracked.get(name)
			const all = list && fillSeries(list, books)
			return {
				name,
				read: (by.get(name) ?? []).sort(bySeriesOrder),
				all,
				finished: all?.every((b) => b.status === 'read'),
			}
		})
		.sort(
			(a, b) =>
				b.read.length - a.read.length ||
				(avgRating(b.read) ?? 0) - (avgRating(a.read) ?? 0) ||
				a.name.localeCompare(b.name),
		)
}
