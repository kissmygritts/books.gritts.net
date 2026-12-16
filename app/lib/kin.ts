// The book page's facts: anything other books share with this one (a
// rating, a genre, a place). Picking one lights the finished books that
// share it. A fact no finished book shares is left out.
import type { Book } from '@/lib/book'
import { RATING_MAX } from '@/lib/book'
import { byFinishDesc, genres } from '@/lib/derive'
import { longDate } from '@/lib/format'
import { seriesLabel } from '@/lib/series'

/** The finished books, newest first: the dots on every book's page. Both
 * the page and /shelf.json use it, so a dot's index means the same book. */
export const shelf = <T extends Book>(books: readonly T[]): T[] =>
	books.filter((b) => b.finished_at).sort(byFinishDesc)

interface Trait {
	key: string
	/** In the picker's list: "Tagged western". */
	name: string
	/** After "8 other books": "tagged western". */
	phrase: string
	test: (b: Book) => boolean
}

export interface Fact extends Omit<Trait, 'test'> {
	/** Indexes into the shelf of the other books that share it. */
	kin: number[]
}

// Genres are kept in lowercase; these aren't plain words.
const GENRE_LABEL: Record<string, string> = {
	ai: 'AI',
	litrpg: 'LitRPG',
	'star wars': 'Star Wars',
}
export const genreName = (g: string) => GENRE_LABEL[g] ?? g

const GENDER: Record<string, string> = {
	woman: 'by women',
	man: 'by men',
	nonbinary: 'by nonbinary authors',
}

const PAGE_CAP = 800

function traits(b: Book): Trait[] {
	const out: Trait[] = []
	const add = (
		key: string,
		phrase: string,
		test: Trait['test'],
		name = phrase.charAt(0).toUpperCase() + phrase.slice(1),
	) => out.push({ key, name, phrase, test })

	if (b.rating)
		add(
			'rating',
			`rated ${b.rating}/${RATING_MAX}`,
			(x) => x.rating === b.rating,
		)
	if (b.finished_at) {
		const month = b.finished_at.slice(0, 7)
		const label = longDate(b.finished_at).replace(/^\d+ /, '')
		add(
			'month',
			`finished in ${label}`,
			(x) => !!x.finished_at?.startsWith(month),
		)
	}
	if (b.audible != null)
		add(
			'format',
			b.audible ? 'I listened to' : 'read in print or as an ebook',
			(x) => x.audible === b.audible,
			b.audible ? 'Audiobook' : 'Print or ebook',
		)
	if (b.pages) {
		const lo = Math.min(Math.floor(b.pages / 100) * 100, PAGE_CAP)
		const hi = lo === PAGE_CAP ? Number.POSITIVE_INFINITY : lo + 99
		const range =
			lo === PAGE_CAP ? `${PAGE_CAP} pages or more` : `${lo} to ${hi} pages`
		add(
			'pages',
			lo === 0 ? 'under 100 pages' : `of ${range}`,
			(x) => !!x.pages && x.pages >= lo && x.pages <= hi,
			lo === 0 ? 'Under 100 pages' : range,
		)
	}
	if (b.publication_year) {
		const decade = Math.floor(b.publication_year / 10)
		add(
			'year',
			`first published in the ${decade}0s`,
			(x) =>
				!!x.publication_year && Math.floor(x.publication_year / 10) === decade,
		)
	}
	for (const g of genres(b))
		add(`genre:${g}`, `tagged ${genreName(g)}`, (x) =>
			genres(x).includes(g),
		)
	for (const s of b.series ?? [])
		add(`series:${s}`, `in ${seriesLabel(s)}`, (x) => !!x.series?.includes(s))
	for (const a of b.awards ?? [])
		add(
			`award:${a}`,
			`that won the ${a}`,
			(x) => !!x.awards?.includes(a),
			`Won the ${a}`,
		)
	if (b.debut)
		add('debut', 'that were a debut', (x) => x.debut === true, 'Debut')
	if (b.challenged)
		add(
			'challenged',
			'on a challenged or banned list',
			(x) => x.challenged === true,
			'Challenged',
		)
	for (const p of b.places ?? [])
		add(`place:${p}`, `set in ${p}`, (x) => !!x.places?.includes(p))
	for (const a of b.author ?? [])
		add(`author:${a}`, `by ${a}`, (x) => !!x.author?.includes(a))
	for (const c of b.author_country ?? [])
		add(
			`country:${c}`,
			c === 'United States' ? 'by American authors' : `by authors from ${c}`,
			(x) => !!x.author_country?.includes(c),
		)
	if (b.original_language && b.original_language !== 'English')
		add(
			'language',
			`translated from ${b.original_language}`,
			(x) => x.original_language === b.original_language,
		)
	// The goal tag says "man" already.
	if (b.white_male_author)
		add('tag', 'by white men', (x) => x.white_male_author === true)
	else
		for (const g of new Set(b.author_gender ?? []))
			add(
				`gender:${g}`,
				GENDER[g] ?? `by authors tagged ${g}`,
				(x) => !!x.author_gender?.includes(g),
			)
	if (b.author_poc)
		add('poc', 'by authors of color', (x) => x.author_poc === true)
	if (b.author_indigenous)
		add('indigenous', 'by Indigenous authors', (x) => x.author_indigenous === true)
	if (b.author_lgbtq)
		add('lgbtq', 'by LGBTQ+ authors', (x) => x.author_lgbtq === true)
	return out
}

/** A book's shared facts, each with the other finished books that share it. */
export function factsOf(b: Book, dots: readonly Book[]): Fact[] {
	return traits(b)
		.map(({ test, ...t }) => ({
			...t,
			kin: dots.flatMap((x, i) => (x.slug !== b.slug && test(x) ? [i] : [])),
		}))
		.filter((f) => f.kin.length)
}

/** The fact a page opens on: the most telling, so the rarest with a few
 * books to show. The month finished is only a coincidence. */
export function openingFact(facts: readonly Fact[]): string | null {
	const by = facts
		.filter((f) => f.key !== 'month')
		.sort((a, b) => a.kin.length - b.kin.length)
	return (by.find((f) => f.kin.length >= 3) ?? by.at(-1) ?? facts[0])?.key ?? null
}
