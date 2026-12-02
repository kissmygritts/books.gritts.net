// The stores page: independent bookstores (content/stores/*.yml) and the
// books bought at each, matched to the vault's books.
import type { Book } from '@/lib/book'
import { fillTracked } from '@/lib/tracked'

export interface StoreList {
	name: string
	url?: string | null
	city?: string | null
	address?: string | null
	/** WGS84 degrees. */
	lat?: number | null
	lng?: number | null
	trips: {
		/** ISO yyyy-mm-dd. YAML may hand back a Date. */
		date: string | Date
		books: { title: string; author?: string[] | null; slug?: string | null }[]
	}[]
}

export interface StoreGroup {
	store: StoreList
	/** Bought books in purchase order, vault books where they match. */
	books: Book[]
	/** The latest trip, ISO. */
	last: string
}

const iso = (d: string | Date) =>
	typeof d === 'string' ? d : d.toISOString().slice(0, 10)

/** Every store, most recent trip first, then most books, then name. */
export function readStores(
	stores: readonly StoreList[],
	books: readonly Book[],
): StoreGroup[] {
	return stores
		.map((store) => {
			const trips = [...store.trips].sort((a, b) =>
				iso(a.date).localeCompare(iso(b.date)),
			)
			const entries = trips.flatMap((t) => t.books)
			return {
				store,
				books: fillTracked(entries, books, books, (e) => ({
					title: e.title,
					slug: `bought:${store.name}:${e.title}`,
					status: 'to-read',
					author: e.author ?? null,
				})).slice(0, entries.length),
				last: iso(trips.at(-1)?.date ?? ''),
			}
		})
		.sort(
			(a, b) =>
				b.last.localeCompare(a.last) ||
				b.books.length - a.books.length ||
				a.store.name.localeCompare(b.store.name),
		)
}

/** "San Diego, CA" → "san-diego-ca": public/geo/streets/<slug>.quantized.json, as scripts/streets.ts names it. */
export const citySlug = (city: string) =>
	city
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
