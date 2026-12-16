// The data contract: the frontmatter of content/books/<slug>.md. Only title, slug and status are
// guaranteed; to-read books leave most fields empty. Mirrors the `books`
// collection schema in content.config.ts; keep the two in step.

export type BookStatus = 'to-read' | 'reading' | 'read' | 'abandoned'

export interface Book {
	title: string
	slug: string
	status: BookStatus
	author?: string[] | null
	cover_image?: string | null
	genre?: string[] | null
	pages?: number | null
	publication_year?: number | null
	isbn?: number | string | null
	started_at?: string | null
	finished_at?: string | null
	/** 1–8, the owner's own scale. Never rescale. */
	rating?: number | null
	/** URL, or "none" when there is no article. */
	wikipedia?: string | null
	hardcover_id?: string | null
	storygraph_id?: string | null
	audible?: boolean | null
	/** Formats the owner owns: physical / ebook / audiobook; empty = none. Not how it was read (`audible`). */
	copies?: ('physical' | 'ebook' | 'audiobook')[] | null
	series?: string[] | null
	series_number?: number | null
	/** Yearly goal tag. false counts toward the goal; null = untagged. */
	white_male_author?: boolean | null
	/** One entry per author: man / woman / nonbinary. */
	author_gender?: string[] | null
	/** true if any author is a person of color. */
	author_poc?: boolean | null
	/** Author nationality, one or more countries (plain text, e.g. "United States"). */
	author_country?: string[] | null
	/** Language the book was first written in. Translated = not "English". */
	original_language?: string | null
	/** Region first (US state, else country), optional city. */
	places?: string[] | null
	/** true if any author is Indigenous, anywhere. */
	author_indigenous?: boolean | null
	/** true if any author has publicly identified as LGBTQ+. */
	author_lgbtq?: boolean | null
	/** Death years of the authors who have died; empty = all living. */
	author_died?: number[] | null
	/** true if this is the first book of any of its authors. */
	debut?: boolean | null
	/** Major juried prizes the book won; empty = none. */
	awards?: string[] | null
	/** On an ALA Top 10 / Top 100 list or in PEN America's ban index. */
	challenged?: boolean | null
}

export const RATING_MAX = 8

export type AuthorTag = 'wm' | 'other' | 'untagged'

export function authorTag(value: boolean | null | undefined): AuthorTag {
	if (value === true) return 'wm'
	if (value === false) return 'other'
	return 'untagged'
}

export const AUTHOR_TAG_LABEL: Record<AuthorTag, string> = {
	other: 'Everyone else',
	wm: 'White men',
	untagged: 'Untagged',
}

/** One book's tag, for a row: "White man" rather than "White men". */
export const AUTHOR_TAG_SINGLE: Record<AuthorTag, string> = {
	other: 'Everyone else',
	wm: 'White man',
	untagged: 'Untagged',
}

export const STATUS_LABEL: Record<BookStatus, string> = {
	read: 'Finished',
	reading: 'Reading',
	'to-read': 'Up next',
	abandoned: 'Abandoned',
}

/** The book's page. Null for an unread placeholder in a tracked list
 * (slug `unread:…` or `bought:…`), which has none. */
export const bookPath = (b: Pick<Book, 'slug'>): string | null =>
	b.slug.includes(':') ? null : `/books/${b.slug}`

export type Form = 'fiction' | 'non-fiction'

export const FORM_LABEL: Record<Form, string> = {
	fiction: 'Fiction',
	'non-fiction': 'Non-fiction',
}

/** Fiction or non-fiction, from the genre tags; null when they don't say. */
export function bookForm(genre: string[] | null | undefined): Form | null {
	if (!genre?.length) return null
	if (
		genre.some(
			(g) => g === 'non-fiction' || g === 'technical' || g === 'memoir',
		)
	)
		return 'non-fiction'
	if (genre.some((g) => g.endsWith('fiction'))) return 'fiction'
	return null
}

/** Boolean fields where null means unknown. Nuxt Content decodes them with
 * Boolean(value), so readers must put the nulls back (useLedger, server/utils). */
export const NULLABLE_BOOLEANS = [
	'white_male_author',
	'audible',
	'author_poc',
	'author_indigenous',
	'author_lgbtq',
	'debut',
	'challenged',
] as const
