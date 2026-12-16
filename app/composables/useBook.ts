// One book for its page (/books/<slug>): its fields, its review (the
// markdown under the frontmatter), the facts it shares
// with the finished books, and the books finished before and after it. Worked
// out from every book, but only the result is in the page's payload.
import type { BooksCollectionItem } from '@nuxt/content'
import { type AuthorTag, authorTag, type Book } from '@/lib/book'
import { type Fact, factsOf, shelf } from '@/lib/kin'

export type BookLink = Pick<Book, 'slug' | 'title'>

export interface BookPage {
	book: Book
	/** Null when nothing is written under the frontmatter. */
	review: Pick<BooksCollectionItem, 'body'> | null
	/** The finished books' tags, newest first: the dots. */
	dots: AuthorTag[]
	/** This book's dot; -1 when it isn't finished. */
	index: number
	facts: Fact[]
	/** Finished just before and just after this one. */
	before: BookLink | null
	after: BookLink | null
}

export async function useBook(slug: string) {
	const { data } = await useAsyncData(`book:${slug}`, () => fetchBook(slug))
	return data
}

const link = (b: Book | undefined): BookLink | null =>
	b ? { slug: b.slug, title: b.title } : null

async function fetchBook(slug: string): Promise<BookPage | null> {
	const [row, books] = await Promise.all([
		queryCollection('books')
			.where('slug', '=', slug)
			.select('body')
			.first(),
		fetchBooks(),
	])
	const found = books.find((b) => b.slug === slug)
	if (!row || !found) return null
	const { body } = row
	const book = found
	const finished = shelf(books)
	const index = finished.findIndex((b) => b.slug === slug)
	return {
		book,
		review: body?.value?.length ? { body } : null,
		dots: finished.map((b) => authorTag(b.white_male_author)),
		index,
		facts: factsOf(book, finished),
		before: index < 0 ? null : link(finished[index + 1]),
		after: index < 0 ? null : link(finished[index - 1]),
	}
}
