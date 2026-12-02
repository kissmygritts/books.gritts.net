// The year in review (`/[year]`): one year's finished books picked apart.
// Pure functions over the ledger's books; not in the private ledger.
import type { Book } from '@/lib/book'
import { byFinishAsc } from '@/lib/derive'
import type { LedgerBook } from '@/lib/ledger'
import type { SeriesGroup } from '@/lib/series'
import { daysOf, pagesOf } from '@/lib/shape'

/** How many books the longest and fastest lists show. */
export const REVIEW_TOP = 5

/** Every book at the year's highest rating, oldest finish first. */
export function topRated(books: readonly LedgerBook[]): LedgerBook[] {
	const top = Math.max(0, ...books.map((b) => b.rating ?? 0))
	return top ? books.filter((b) => b.rating === top).sort(byFinishAsc) : []
}

/** The REVIEW_TOP books with the most pages. */
export function longest(books: readonly LedgerBook[]): LedgerBook[] {
	return books
		.filter((b) => pagesOf(b))
		.sort(
			(a, b) =>
				(pagesOf(b) ?? 0) - (pagesOf(a) ?? 0) || a.title.localeCompare(b.title),
		)
		.slice(0, REVIEW_TOP)
}

/** The REVIEW_TOP books with the fewest days from start to finish (both
 * dates needed); a tie goes to the longer book. */
export function fastest(books: readonly LedgerBook[]): LedgerBook[] {
	return books
		.filter((b) => daysOf(b) != null)
		.sort(
			(a, b) =>
				(daysOf(a) ?? 0) - (daysOf(b) ?? 0) ||
				(pagesOf(b) ?? 0) - (pagesOf(a) ?? 0) ||
				a.title.localeCompare(b.title),
		)
		.slice(0, REVIEW_TOP)
}

export interface NewAuthors {
	/** Authors first read this year, in order of their first finish. */
	names: string[]
	/** Every author of the year's books. */
	all: number
	/** The year's books with at least one new author. */
	first: LedgerBook[]
	/** The rest: every author read before. */
	again: LedgerBook[]
}

/**
 * Authors first read in `year`: no read book by them finished in an earlier
 * year, and none read with no finish date (when is unknown, so not new).
 */
export function newAuthors(
	all: readonly Book[],
	books: readonly LedgerBook[],
	year: number,
): NewAuthors {
	const before = new Set(
		all
			.filter(
				(b) =>
					b.status === 'read' &&
					(!b.finished_at || +b.finished_at.slice(0, 4) < year),
			)
			.flatMap((b) => b.author ?? []),
	)
	const names: string[] = []
	const authors = new Set<string>()
	const first: LedgerBook[] = []
	const again: LedgerBook[] = []
	for (const b of [...books].sort(byFinishAsc)) {
		const fresh = (b.author ?? []).filter((a) => !before.has(a))
		for (const a of b.author ?? []) authors.add(a)
		for (const a of fresh) if (!names.includes(a)) names.push(a)
		;(fresh.length ? first : again).push(b)
	}
	return { names, all: authors.size, first, again }
}

/**
 * Tracked series finished in `year`: every volume read, and the last of
 * them finished that year. Untracked series never count: without a volume
 * list there's no telling the series is done. Oldest finish first.
 */
export function seriesFinished(
	groups: readonly SeriesGroup[],
	year: number,
): SeriesGroup[] {
	const last = (g: SeriesGroup) =>
		(g.all ?? [])
			.map((b) => b.finished_at ?? '')
			.sort()
			.at(-1) ?? ''
	return groups
		.filter((g) => g.finished && last(g).startsWith(String(year)))
		.sort((a, b) => last(a).localeCompare(last(b)))
}

