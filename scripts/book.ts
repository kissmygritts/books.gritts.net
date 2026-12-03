// Start a book file: content/books/<slug>.md with every key present, all
// null but title, slug, author and status "to-read". Refuses if the file
// exists. Fill the rest by hand (npm run lookup), then npm run lint:books.
//
//   npm run book -- new "Title" "Author" ["Second author" ...]
import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { type BookData, FIELDS, slugify, writeBook } from './books.ts'

const DIR = join(import.meta.dirname, '..', 'content', 'books')

const [cmd, title, ...authors] = process.argv.slice(2)
if (cmd !== 'new' || !title?.trim() || !authors.length) {
	console.error('usage: npm run book -- new "Title" "Author" ["Author" ...]')
	process.exit(2)
}

const slug = slugify(title)
if (!slug) {
	console.error(`no slug for title: ${title}`)
	process.exit(1)
}
const path = join(DIR, `${slug}.md`)
if (existsSync(path)) {
	console.error(`exists: ${relative(process.cwd(), path)}`)
	process.exit(1)
}

const data: BookData = {}
for (const k of FIELDS) data[k] = null
Object.assign(data, {
	title: title.trim(),
	slug,
	status: 'to-read',
	author: authors.map((a) => a.trim()),
})
writeBook(path, { data, body: '' })
console.log(relative(process.cwd(), path))
