// Draft a series' volume list from Hardcover for content/series/.
//
//   npm run series -- "The Expanse"          print the draft
//   npm run series -- "The Expanse" --write  write content/series/<slug>.yml
//
// Pass the name as the vault's `series` spells it ("Red Rising (series)");
// the lookup drops the "(series)" suffix and tries with and without a
// leading "The". When Hardcover names it otherwise, add --as="<name>"
// (repeatable) to try those names too; when several series match and the
// wrong one wins, rerun with --id=<series id> from the draft's header.
// Needs HARDCOVER_TOKEN in .env. Two requests a run;
// Hardcover allows 60 an hour.
//
// Hardcover puts every edition, translation and omnibus in a series, so
// this keeps English books (or unknown language with a few readers) that
// aren't compilations, one per position (the most-read edition), and lists
// the editions it passed over as comments. Fractional positions (novellas,
// 1.5) and books with no position come out commented, to uncomment by hand.
// It's a draft: read it, trim it, then commit it. The site never calls
// Hardcover.
import { existsSync, writeFileSync } from 'node:fs'
import { hc, isEnglish, scalar, slugify } from './hardcover.ts'

interface HcSeries {
	id: number
	name: string
	books_count: number | null
	primary_books_count: number | null
	author: { name: string } | null
}

interface HcBook {
	id: number
	title: string
	release_year: number | null
	users_count: number
	compilation: boolean | null
	default_physical_edition: { language: { code2: string } | null } | null
	contributions: {
		author: { name: string } | null
		contribution: string | null
	}[]
}

const authorsOf = (b: HcBook) =>
	b.contributions
		.filter((c) => !c.contribution || c.contribution === 'Author')
		.map((c) => c.author?.name)
		.filter((n): n is string => !!n)

const list = (xs: string[]) => `[${xs.map(scalar).join(', ')}]`

async function main() {
	const args = process.argv.slice(2)
	const write = args.includes('--write')
	const name = args.find((a) => !a.startsWith('--'))
	const opt = (k: string) =>
		args
			.filter((a) => a.startsWith(`--${k}=`))
			.map((a) => a.slice(k.length + 3))
	if (!name)
		throw new Error(
			'usage: series "<series name>" [--as="<Hardcover name>"]... [--id=<series id>] [--write]',
		)

	const bare = name.replace(/\s+\(series\)$/, '')
	const names = [
		...new Set([
			name,
			bare,
			bare.replace(/^The\s+/, ''),
			`The ${bare}`,
			...opt('as'),
		]),
	]
	const id = Number(opt('id')[0]) || null
	const { series } = await hc<{ series: HcSeries[] }>(
		`query ($where: series_bool_exp!) {
			series(where: $where) {
				id name books_count primary_books_count author { name }
			}
		}`,
		{ where: id ? { id: { _eq: id } } : { name: { _in: names } } },
	)
	if (!series.length)
		throw new Error(
			`No Hardcover series named ${names.map((n) => `"${n}"`).join(', ')}`,
		)
	// A missing primary count isn't zero: fall back to every book.
	const size = (s: HcSeries) => s.primary_books_count ?? s.books_count ?? 0
	series.sort(
		(a, b) => size(b) - size(a) || (b.books_count ?? 0) - (a.books_count ?? 0),
	)
	const [pick, ...others] = series

	const { book_series } = await hc<{
		book_series: { position: number | null; book: HcBook }[]
	}>(
		`query ($id: Int!) {
			book_series(where: { series_id: { _eq: $id } }) {
				position
				book {
					id title release_year users_count compilation
					default_physical_edition { language { code2 } }
					contributions { author { name } contribution }
				}
			}
		}`,
		{ id: pick.id },
	)

	const compilations: string[] = []
	let foreign = 0
	const byPos = new Map<number | null, HcBook[]>()
	for (const { position, book } of book_series) {
		if (book.compilation) compilations.push(book.title.trim())
		else if (!isEnglish(book)) foreign++
		else byPos.set(position, [...(byPos.get(position) ?? []), book])
	}
	for (const bs of byPos.values())
		bs.sort((a, b) => b.users_count - a.users_count)

	const positions = [...byPos.keys()]
		.filter((p): p is number => p !== null)
		.sort((a, b) => a - b)
	const whole = positions.filter(Number.isInteger)
	const firsts = whole.map((p) => (byPos.get(p) ?? [])[0])
	const authorKey = (b: HcBook) => authorsOf(b).join('|')
	const shared =
		firsts.length && firsts.every((b) => authorKey(b) === authorKey(firsts[0]))
			? authorsOf(firsts[0])
			: null

	const entry = (p: number | null, b: HcBook) => {
		const parts = [
			`position: ${p ?? '?'}`,
			`title: ${scalar(b.title.trim())}`,
			`year: ${b.release_year ?? '?'}`,
		]
		if (!shared && authorsOf(b).length)
			parts.push(`author: ${list(authorsOf(b))}`)
		parts.push(`hardcover: ${b.id}`)
		return `- { ${parts.join(', ')} }`
	}
	const block = (p: number | null) => {
		const [best, ...rest] = byPos.get(p) ?? []
		const off = p === null || !Number.isInteger(p) || !best.release_year
		return [
			`  ${off ? '# ' : ''}${entry(p, best)}`,
			...rest.map(
				(b) =>
					`  #   also at ${p ?? 'no position'}: ${b.title.trim()} (${b.release_year ?? '?'}, ${b.users_count} readers, hardcover ${b.id})`,
			),
		]
	}

	const lines = [
		`# ${bare}: drafted from Hardcover on ${new Date().toISOString().slice(0, 10)}`,
		`# by scripts/series.ts (series ${pick.id}: ${pick.primary_books_count ?? '?'} primary`,
		`# books, ${pick.books_count ?? '?'} in all), then edited by hand. Position order.`,
		'# Commented entries: fractional positions, no position or no year.',
		'# Each title is matched to a vault book in this series, ignoring case,',
		'# punctuation and a leading "The"; add `slug:` when they differ.',
		...others
			.filter((s) => s.primary_books_count !== 0)
			.map(
				(s) =>
					`# Also on Hardcover: "${s.name}" (series ${s.id}, ${s.primary_books_count ?? '?'} primary books, ${s.books_count ?? '?'} in all${s.author ? `, ${s.author.name}` : ''}).`,
			),
		...(others.some((s) => s.primary_books_count === 0)
			? [
					`# And ${others.filter((s) => s.primary_books_count === 0).length} more by that name with no primary books.`,
				]
			: []),
		`name: ${scalar(name)}`,
		...(shared ? [`author: ${list(shared)}`] : []),
		'volumes:',
		...positions.flatMap(block),
		// No position: each its own book, not editions of one.
		...(byPos.get(null) ?? []).map((b) => `  # ${entry(null, b)}`),
		...compilations.map((t) => `# skipped, compilation: ${t}`),
		...(foreign ? [`# skipped: ${foreign} editions not in English`] : []),
	]
	const out = `${lines.join('\n')}\n`

	if (!write) return process.stdout.write(out)
	const path = `content/series/${slugify(bare)}.yml`
	if (existsSync(path)) {
		process.stdout.write(out)
		throw new Error(`${path} exists; not overwriting. The draft is above.`)
	}
	writeFileSync(path, out)
	console.error(`Wrote ${path}: ${whole.length} volumes.`)
}

main().catch((e) => {
	console.error(e instanceof Error ? e.message : e)
	process.exit(1)
})
