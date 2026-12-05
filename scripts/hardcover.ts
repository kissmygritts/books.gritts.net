// Shared by scripts/bibliography.ts and scripts/series.ts: Hardcover's
// GraphQL API and the YAML helpers for their drafts. Needs HARDCOVER_TOKEN
// in .env (never print it); Hardcover allows 60 requests an hour. In a
// Claude Code cloud environment, set HARDCOVER_TOKEN=injected and add the
// token as a network secret for api.hardcover.app: no header is sent, and
// the sandbox's proxy adds it.

const API = 'https://api.hardcover.app/v1/graphql'

export async function hc<T>(query: string, variables: object): Promise<T> {
	const token = process.env.HARDCOVER_TOKEN
	if (!token) throw new Error('HARDCOVER_TOKEN is not set (see .env)')
	const res = await fetch(API, {
		method: 'POST',
		headers: {
			...(token === 'injected'
				? {}
				: {
						authorization: token.startsWith('Bearer')
							? token
							: `Bearer ${token}`,
					}),
			'content-type': 'application/json',
			'user-agent': 'books-bibliography-script',
		},
		body: JSON.stringify({ query, variables }),
	})
	const json = await res.json().catch(() => null)
	if (json?.errors) throw new Error(JSON.stringify(json.errors))
	if (!res.ok || !json?.data)
		throw new Error(`Hardcover ${res.status}: ${JSON.stringify(json)}`)
	return json.data as T
}

/** Fewest Hardcover readers for a book of unknown language to count. */
export const MIN_READERS_UNKNOWN_LANGUAGE = 3

/** English, or unknown language with a few readers. */
export function isEnglish(b: {
	users_count: number
	default_physical_edition: { language: { code2: string } | null } | null
}): boolean {
	const lang = b.default_physical_edition?.language?.code2
	if (lang) return lang === 'en'
	return b.users_count >= MIN_READERS_UNKNOWN_LANGUAGE
}

export const shortTitle = (t: string) => t.trim().split(/:\s/)[0].trim()
export const key = (t: string) =>
	shortTitle(t)
		.toLowerCase()
		.replace(/^the\s+/, '')
		.replace(/[^a-z0-9]/g, '')
export const slugify = (s: string) =>
	s
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
// Plain where YAML allows it, double-quoted (JSON is valid YAML) otherwise.
export const scalar = (s: string) =>
	/[:,[\]{}#"&*!|>%@`]|^['\s-?]|\s$/.test(s) ? JSON.stringify(s) : s
