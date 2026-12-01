// Draft an author's bibliography from Hardcover for content/authors/.
//
//   npm run bibliography -- "Louise Erdrich"          print the draft
//   npm run bibliography -- "Louise Erdrich" --write  write content/authors/<slug>.yml
//
// Needs HARDCOVER_TOKEN in .env. Two requests a run; Hardcover allows 60 an
// hour. Hardcover lists every edition, translation
// and anthology an author touched, so this keeps the books they wrote, in
// English (or unknown language with a few readers), not compilations,
// one per title (the most-read edition). Children's and young-adult books
// come out commented, to uncomment by hand. It's a draft: read it, trim it,
// then commit it. The site never calls Hardcover.
import { existsSync, writeFileSync } from 'node:fs'

const API = 'https://api.hardcover.app/v1/graphql'
/** Fewest Hardcover readers for a book of unknown language to count. */
const MIN_READERS_UNKNOWN_LANGUAGE = 3
const YOUNG = /children|juvenile|young adult|picture book|middle grade/i

interface HcBook {
	id: number
	title: string
	release_year: number | null
	users_count: number
	compilation: boolean | null
	cached_tags: { Genre?: { tag: string }[] } | null
	default_physical_edition: { language: { code2: string } | null } | null
	contributions: { author_id: number; contribution: string | null }[]
}

async function hc<T>(query: string, variables: object): Promise<T> {
	const token = process.env.HARDCOVER_TOKEN
	if (!token) throw new Error('HARDCOVER_TOKEN is not set (see .env)')
	const res = await fetch(API, {
		method: 'POST',
		headers: {
			authorization: token.startsWith('Bearer') ? token : `Bearer ${token}`,
			'content-type': 'application/json',
			'user-agent': 'books-bibliography-script',
		},
		body: JSON.stringify({ query, variables }),
	})
	const json = await res.json()
	if (json.errors) throw new Error(JSON.stringify(json.errors))
	return json.data as T
}

const shortTitle = (t: string) => t.trim().split(/:\s/)[0].trim()
const key = (t: string) =>
	shortTitle(t)
		.toLowerCase()
		.replace(/^the\s+/, '')
		.replace(/[^a-z0-9]/g, '')
const slugify = (s: string) =>
	s
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
// Plain where YAML allows it, double-quoted (JSON is valid YAML) otherwise.
const scalar = (s: string) =>
	/[:,[\]{}#"&*!|>%@`]|^['\s-?]|\s$/.test(s) ? JSON.stringify(s) : s

async function main() {
	const args = process.argv.slice(2)
	const write = args.includes('--write')
	const name = args.find((a) => !a.startsWith('--'))
	if (!name) throw new Error('usage: bibliography "<author name>" [--write]')

	// Hardcover can have several records for one name; take them all.
	const { authors } = await hc<{ authors: { id: number }[] }>(
		'query ($name: String!) { authors(where: { name: { _eq: $name } }) { id } }',
		{ name },
	)
	if (!authors.length) throw new Error(`No Hardcover author named "${name}"`)
	const ids = authors.map((a) => a.id)

	const { books } = await hc<{ books: HcBook[] }>(
		`query ($ids: [Int!]) {
			books(where: { contributions: { author_id: { _in: $ids } } }) {
				id title release_year users_count compilation cached_tags
				default_physical_edition { language { code2 } }
				contributions { author_id contribution }
			}
		}`,
		{ ids },
	)

	const kept = books.filter((b) => {
		const role = b.contributions.find((c) => ids.includes(c.author_id))
		if (role?.contribution && role.contribution !== 'Author') return false
		if (b.compilation || !b.release_year) return false
		const lang = b.default_physical_edition?.language?.code2
		if (lang) return lang === 'en'
		return b.users_count >= MIN_READERS_UNKNOWN_LANGUAGE
	})
	const best = new Map<string, HcBook>()
	for (const b of kept) {
		const k = key(b.title)
		const was = best.get(k)
		if (!was || b.users_count > was.users_count) best.set(k, b)
	}
	const list = [...best.values()].sort(
		(a, b) =>
			(a.release_year ?? 0) - (b.release_year ?? 0) ||
			a.title.localeCompare(b.title),
	)

	const lines = [
		`# ${name}: drafted from Hardcover on ${new Date().toISOString().slice(0, 10)}`,
		'# by scripts/bibliography.ts, then edited by hand. Publication order.',
		"# Commented entries are tagged children's or young adult on Hardcover.",
		'# Each title is matched to a vault book by this author, ignoring case,',
		'# punctuation, a subtitle and a leading "The"; add `slug:` when they differ.',
		`name: ${scalar(name)}`,
		'books:',
		...list.map((b) => {
			const young = (b.cached_tags?.Genre ?? []).some((g) => YOUNG.test(g.tag))
			const entry = `- { title: ${scalar(shortTitle(b.title))}, year: ${b.release_year}, hardcover: ${b.id} }`
			return `  ${young ? '# ' : ''}${entry}`
		}),
	]
	const out = `${lines.join('\n')}\n`

	if (!write) return process.stdout.write(out)
	const path = `content/authors/${slugify(name)}.yml`
	if (existsSync(path)) {
		process.stdout.write(out)
		throw new Error(`${path} exists; not overwriting. The draft is above.`)
	}
	writeFileSync(path, out)
	console.error(`Wrote ${path}: ${list.length} books.`)
}

main().catch((e) => {
	console.error(e instanceof Error ? e.message : e)
	process.exit(1)
})
