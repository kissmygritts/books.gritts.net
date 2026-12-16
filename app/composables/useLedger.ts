// The ledger's data for `/`: every book in the ledger's order, the finished
// ones, the ones being read, their years, and the build date that stands in for "today".
import { type Book, NULLABLE_BOOLEANS } from '@/lib/book'
import { finishedBooks, ledgerBooks, ledgerYears } from '@/lib/ledger'

export async function useLedger() {
	// Read before the await: composables lose the Nuxt instance after it.
	const generatedAt = useRuntimeConfig().public.generatedAt as string
	const { data } = await useAsyncData('books', fetchBooks)
	const { all, finished, reading } = ledgerFrom(data)
	const years = computed(() => ledgerYears(finished.value))
	const currentYear = +generatedAt.slice(0, 4)
	const currentMonth = +generatedAt.slice(5, 7) - 1
	return { all, finished, reading, years, generatedAt, currentYear, currentMonth }
}

/** The books `useLedger` fetched, without the await: for a component outside
 * the page (the nav's search), once the page has loaded them. */
export function useLedgerBooks() {
	return ledgerFrom(useNuxtData<Book[]>('books').data)
}

function ledgerFrom(data: Ref<Book[] | null | undefined>) {
	const all = computed(() => ledgerBooks((data.value ?? []) as Book[]))
	const finished = computed(() => finishedBooks(all.value))
	// Being read now, newest start first: only the home grid shows them.
	const reading = computed(() =>
		all.value.filter((b) => b.status === 'reading' && !b.finished_at),
	)
	return { all, finished, reading }
}

// Nuxt Content decodes BOOLEAN columns with Boolean(value), so a null or
// missing `white_male_author` / `audible` / `author_poc` (and the other
// author / book flags below) comes back as false ("everyone
// else", "print"). The column itself stores NULL, so ask for those rows and
// put the nulls back. The files, and so the data contract, are untouched.

// Only the fields the site reads, to keep the page payload small.
const FIELDS = [
	'title',
	'slug',
	'status',
	'author',
	'cover_image',
	'genre',
	'pages',
	'publication_year',
	'started_at',
	'finished_at',
	'rating',
	'wikipedia',
	'audible',
	'copies',
	'white_male_author',
	'author_gender',
	'author_poc',
	'author_country',
	'original_language',
	'places',
	'author_indigenous',
	'author_lgbtq',
	'author_died',
	'debut',
	'awards',
	'challenged',
	'series',
	'series_number',
] as const

export async function fetchBooks(): Promise<Book[]> {
	const [books, ...nulls] = await Promise.all([
		queryCollection('books')
			.select(...FIELDS)
			.all(),
		...NULLABLE_BOOLEANS.map((f) =>
			queryCollection('books').where(f, 'IS NULL').select('slug').all(),
		),
	])
	return books.map((b) => {
		const out: Book = { ...(b as Book) }
		NULLABLE_BOOLEANS.forEach((f, i) => {
			if (nulls[i]?.some((n) => n.slug === b.slug)) out[f] = null
		})
		return out
	})
}
