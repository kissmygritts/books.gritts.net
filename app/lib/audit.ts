// /audit: read books with a gap in their frontmatter, so the vault can be
// filled in. A diversity tag is any author field a lens reads; an empty
// list counts as missing, as it does for the lens.
import type { Book } from '@/lib/book'

export const DIVERSITY_TAGS = [
	['white_male_author', 'White man'],
	['author_gender', 'Gender'],
	['author_poc', 'Person of color'],
	['author_indigenous', 'Indigenous'],
	['author_lgbtq', 'LGBTQ+'],
	['author_country', 'Country'],
	['original_language', 'Language'],
] as const satisfies readonly (readonly [keyof Book, string])[]

const empty = (v: unknown) =>
	v == null || v === '' || (Array.isArray(v) && !v.length)

/** The diversity tags a book lacks, by label. */
export function missingTags(b: Book): string[] {
	return DIVERSITY_TAGS.filter(([f]) => empty(b[f])).map(([, l]) => l)
}

export interface AuditGap {
	key: 'rating' | 'tags' | 'finished'
	title: string
	books: Book[]
}

/** The gaps among read books, each list by title. */
export function auditGaps(books: readonly Book[]): AuditGap[] {
	const read = books
		.filter((b) => b.status === 'read')
		.sort((a, b) => a.title.localeCompare(b.title))
	return [
		{
			key: 'rating',
			title: 'No rating',
			books: read.filter((b) => b.rating == null),
		},
		{
			key: 'tags',
			title: 'Missing diversity tags',
			books: read.filter((b) => missingTags(b).length),
		},
		{
			key: 'finished',
			title: 'No finish date',
			books: read.filter((b) => !b.finished_at),
		},
	]
}
