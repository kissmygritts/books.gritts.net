// Hand-kept lists (an author's bibliography, a series' volumes) merged with
// the vault's books: each entry becomes the vault book it names, or an
// unread placeholder when there isn't one.
import type { Book } from '@/lib/book'

/** Done or under way: anything else in a tracked list shows as unread. */
export const isStarted = (b: Book) =>
	b.status === 'read' || b.status === 'reading'

const key = (t: string) =>
	t
		.toLowerCase()
		.replace(/^the\s+/, '')
		.replace(/[^a-z0-9]/g, '')
// Title before any subtitle ("Shadow Tag: A Novel"), so a draft's short
// title matches the vault's.
const short = (t: string) => key(t.split(/:\s/)[0])

export interface TrackedEntry {
	title: string
	slug?: string | null
}

/**
 * One book per entry, in the entry order: the vault book with that `slug`
 * (any book), else a candidate with the same title ignoring case,
 * punctuation and a leading "The", else one with the same title before a
 * subtitle when only one candidate has it, else `placeholder(entry)`.
 * Candidates no entry matched go last.
 */
export function fillTracked<E extends TrackedEntry>(
	entries: readonly E[],
	candidates: readonly Book[],
	all: readonly Book[],
	placeholder: (e: E) => Book,
): Book[] {
	const used = new Set<string>()
	const free = (b: Book) => !used.has(b.slug)
	const out = entries.map((e) => {
		let hit: Book | undefined
		if (e.slug) hit = all.find((b) => b.slug === e.slug)
		else {
			hit = candidates.find((b) => free(b) && key(b.title) === key(e.title))
			if (!hit) {
				const same = candidates.filter(
					(b) => free(b) && short(b.title) === short(e.title),
				)
				if (same.length === 1) hit = same[0]
			}
		}
		if (!hit) return placeholder(e)
		used.add(hit.slug)
		return hit
	})
	return [...out, ...candidates.filter(free)]
}
