// Normalize every content/books/*.md: keys in FIELDS order, every key
// present (missing ones as null), each value as JSON. Fails on an unknown key.
// Idempotent.
//
//   npm run books:fmt
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { type BookData, FIELDS, parseBook, renderBook } from './books.ts'

const DIR = join(import.meta.dirname, '..', 'content', 'books')
const known = new Set<string>(FIELDS)

let failed = false
const files = readdirSync(DIR)
	.filter((f) => f.endsWith('.md'))
	.sort()
const out: [string, string][] = []
for (const name of files) {
	const path = join(DIR, name)
	const text = readFileSync(path, 'utf8')
	const book = parseBook(text, path)
	const unknown = Object.keys(book.data).filter((k) => !known.has(k))
	if (unknown.length) {
		for (const k of unknown) console.error(`${path}: unknown key ${k}`)
		failed = true
		continue
	}
	const data: BookData = {}
	for (const k of FIELDS) data[k] = book.data[k] ?? null
	const next = renderBook({ data, body: book.body })
	if (next !== text) out.push([path, next])
}
if (failed) process.exit(1)

// Write only once every file has parsed, so a failure leaves nothing half done.
for (const [path, next] of out) writeFileSync(path, next)
console.log(`${files.length} books, ${out.length} rewritten`)
