// /feed.xml: an Atom feed of finished books (status read with a finish date),
// newest finish first. There are no book pages yet, so every entry links to
// /books; ids are tag URIs on the slug, so they stay put if pages come later.
import type { Book } from '~/lib/book'
import { RATING_MAX } from '~/lib/book'

const SITE = 'https://books.gritts.net'
const TAG = 'tag:books.gritts.net,2026'

function esc(s: string): string {
	return s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
}

/** A finish date as an Atom timestamp (noon UTC, since only the day is known). */
const stamp = (day: string) => `${day}T12:00:00Z`

function summary(b: Book): string {
	const parts: string[] = []
	if (b.author?.length) parts.push(`By ${b.author.join(', ')}`)
	if (b.rating != null) parts.push(`rated ${b.rating}/${RATING_MAX}`)
	if (b.pages) parts.push(`${b.pages} pages`)
	if (b.audible === true) parts.push('audiobook')
	else if (b.audible === false) parts.push('print or ebook')
	return `${parts.join(', ')}.`
}

function entry(b: Book): string {
	const authors = (b.author ?? [])
		.map((a) => `<author><name>${esc(a)}</name></author>`)
		.join('')
	return `<entry>
<id>${TAG}:${esc(b.slug)}</id>
<title>${esc(b.title)}</title>
${authors}
<updated>${stamp(b.finished_at as string)}</updated>
<link rel="alternate" type="text/html" href="${SITE}/books"/>
<summary>${esc(summary(b))}</summary>
</entry>`
}

export default defineEventHandler(async (event) => {
	const books = (await allBooks(event))
		.filter((b) => b.status === 'read' && b.finished_at)
		.sort(
			(a, b) =>
				(b.finished_at as string).localeCompare(a.finished_at as string) ||
				a.title.localeCompare(b.title),
		)
	const updated = books[0]?.finished_at
		? stamp(books[0].finished_at)
		: `${useRuntimeConfig(event).public.generatedAt}T12:00:00Z`

	setHeader(event, 'Content-Type', 'application/atom+xml; charset=utf-8')
	return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<id>${TAG}:feed</id>
<title>Books</title>
<subtitle>Every book I finish, newest first.</subtitle>
<link rel="self" type="application/atom+xml" href="${SITE}/feed.xml"/>
<link rel="alternate" type="text/html" href="${SITE}/"/>
<author><name>books.gritts.net</name><uri>${SITE}/</uri></author>
<updated>${updated}</updated>
${books.map(entry).join('\n')}
</feed>
`
})
