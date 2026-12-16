// /shelf.json: what the book card needs for every finished book, newest
// first. The book pages fetch it once, after mount, for the cards over
// their dots, rather than each page carrying all of it.
import { shelf } from '~/lib/kin'

export default defineEventHandler(async (event) =>
	shelf(await allBooks(event)).map((b) => ({
		title: b.title,
		slug: b.slug,
		status: b.status,
		author: b.author,
		cover_image: b.cover_image,
		finished_at: b.finished_at,
		rating: b.rating,
	})),
)
