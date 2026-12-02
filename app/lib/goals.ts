// The yearly goal (content/goals.yml): each year names a lens, and the goal
// is met when its solid dots outnumber its rings. Pips count toward neither.
// A year not listed had no goal.
import type { AuthorTag, Book } from '@/lib/book'
import { plural } from '@/lib/format'
import { type Lens, lensById } from '@/lib/lens'

export type Goals = Map<number, Lens>

/** The goals file's `<year>: <lens id>` pairs. Throws on a bad year or an
 * unknown lens id, so a typo fails the build instead of dropping a goal. */
export function parseGoals(
	meta: Record<string, unknown> | null | undefined,
): Goals {
	const goals: Goals = new Map()
	for (const [key, id] of Object.entries(meta ?? {})) {
		if (!/^\d{4}$/.test(key)) continue
		const lens = lensById(String(id))
		if (!lens)
			throw new Error(`content/goals.yml: ${key} names an unknown lens "${id}"`)
		goals.set(+key, lens)
	}
	return goals
}

/** A year's books sorted into the lens's solid, ring and pip. */
export function goalGroups(
	books: readonly Book[],
	lens: Lens,
): Record<AuthorTag, Book[]> {
	const g: Record<AuthorTag, Book[]> = { other: [], wm: [], untagged: [] }
	for (const b of books) g[lens.tag(b)].push(b)
	return g
}

/** Solid minus ring, signed: "+14 books", "−3 books", "±0 books". */
export function goalDiff(g: Record<AuthorTag, readonly Book[]>): string {
	const n = g.other.length - g.wm.length
	return `${n > 0 ? '+' : n < 0 ? '−' : '±'}${plural(Math.abs(n), 'book')}`
}
