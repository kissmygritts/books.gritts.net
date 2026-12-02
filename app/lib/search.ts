// Search: a book matches when every word typed is in its title, an author or
// a series, ignoring case and accents ("garcia marquez" finds "García
// Márquez"; "abaddon's" finds "Abaddon’s").
import type { Book } from '@/lib/book'

/** Lowercase, accents stripped, curly apostrophes straight. */
export function fold(s: string): string {
	return s
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.replace(/[‘’]/g, "'")
		.toLowerCase()
}

/** A test for one query; an empty query matches nothing. */
export function bookMatcher(query: string): (b: Book) => boolean {
	const words = fold(query).split(/\s+/).filter(Boolean)
	if (!words.length) return () => false
	return (b) => {
		const text = fold(
			[b.title, ...(b.author ?? []), ...(b.series ?? [])].join(' '),
		)
		return words.every((w) => text.includes(w))
	}
}
