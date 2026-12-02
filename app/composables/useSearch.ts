// The search in <SiteNav>, shared with the page it searches: whether it is
// open, what is typed, and the book last chosen from its list (the home
// grid pins that book's card). Escape or leaving the page clears it all.
import { bookMatcher } from '@/lib/search'

/** Pages where search does something. */
export const SEARCH_PATHS = ['/', '/books']

export function useSearch() {
	const open = useState('search-open', () => false)
	const query = useState('search-query', () => '')
	/** The chosen book's slug; `n` counts picks, so picking it again re-pins. */
	const picked = useState<{ slug: string; n: number } | null>(
		'search-picked',
		() => null,
	)
	const active = computed(() => open.value && !!query.value.trim())
	const matches = computed(() => bookMatcher(query.value))

	function pick(slug: string) {
		picked.value = { slug, n: (picked.value?.n ?? 0) + 1 }
	}
	function close() {
		open.value = false
		query.value = ''
		picked.value = null
	}
	return { open, query, picked, active, matches, pick, close }
}
