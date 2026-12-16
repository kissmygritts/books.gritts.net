<script setup lang="ts">
// Books: every book in a table, by status. Finished books follow the shared
// year filter and sort; up next carries the goal projection. The nav's
// search filters every list (and its tab count) while it has a query.
import type { Book, BookStatus } from '@/lib/book'
import { plural } from '@/lib/format'
import { inYear, sumPages, tally } from '@/lib/ledger'

useHead({ title: 'Books' })

const { all, finished, years, currentYear } = await useLedger()
const year = useLedgerYear(years, currentYear)
const status = ref<BookStatus>('read')

const search = useSearch()
const found = (books: Book[]) =>
	search.active.value ? books.filter(search.matches.value) : books
const ofStatus = (s: BookStatus) => all.value.filter((b) => b.status === s)
const shown = (s: BookStatus) => found(ofStatus(s))
// Under "All" the finished list keeps every read book, dated or not.
const shelf = computed(() =>
	found(
		year.value === 'all'
			? ofStatus('read')
			: finished.value.filter((b) => inYear(b, year.value)),
	),
)
const list = computed(() =>
	status.value === 'read'
		? shelf.value
		: shown(status.value).sort(
				(a, b) =>
					(b.started_at ?? '').localeCompare(a.started_at ?? '') ||
					a.title.localeCompare(b.title),
			),
)
const options = computed(() => [
	{ value: 'read' as const, label: 'Finished', count: shelf.value.length },
	{
		value: 'reading' as const,
		label: 'Reading',
		count: shown('reading').length,
	},
	{
		value: 'to-read' as const,
		label: 'Up next',
		count: shown('to-read').length,
	},
	{
		value: 'abandoned' as const,
		label: 'Abandoned',
		count: shown('abandoned').length,
	},
])

// The preview counts every status, whatever the tab.
usePageMeta({
	title: 'Books',
	description: () => {
		const rest = {
			reading: 'reading',
			'to-read': 'up next',
			abandoned: 'abandoned',
		}
		const parts = Object.entries(rest)
			.map(([s, label]) => [ofStatus(s as BookStatus).length, label] as const)
			.filter(([n]) => n)
			.map(([n, label]) => `, ${n} ${label}`)
		return `${plural(ofStatus('read').length, 'book')} finished${parts.join('')}.`
	},
	path: '/books',
})

// An empty list while searching: say so, and where the matches are.
const emptyTitle = computed(() =>
	search.active.value ? `No books match “${search.query.value.trim()}” here.` : undefined,
)
const elsewhere = computed(() => {
	if (!search.active.value) return ''
	const tabs = options.value.filter((o) => o.value !== status.value && o.count)
	const names = tabs.map((o) => o.label)
	const allYears =
		status.value === 'read' && year.value !== 'all' && found(ofStatus('read')).length
	if (allYears) names.unshift('Finished under “All”')
	if (!names.length) return 'Try fewer words.'
	return `Some in ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}.`
})

const summary = computed(() => {
	const n = list.value.length
	const pages = plural(sumPages(list.value), 'page')
	if (search.active.value) {
		const inY = status.value === 'read' && year.value !== 'all' ? `, finished in ${year.value}` : ''
		return `${plural(n, 'book')} ${n === 1 ? 'matches' : 'match'} “${search.query.value.trim()}”${inY}.`
	}
	switch (status.value) {
		case 'read': {
			const undated = list.value.filter((b) => !b.finished_at).length
			return year.value === 'all'
				? `${plural(n, 'book')}, ${pages}, every year.${undated ? ` ${undated} without a finish date sort last.` : ''}`
				: `${plural(n, 'book')}, ${pages}, finished in ${year.value}.`
		}
		case 'reading':
			return `${plural(n, 'book')} on the go.`
		case 'to-read': {
			// The ledger's projection, always against the current year.
			const q = tally(list.value)
			const t = tally(finished.value.filter((b) => inYear(b, currentYear)))
			return (
				`${plural(n, 'book')} waiting: ${q.other} by everyone else, ${q.wm} by white men${q.untagged ? `, ${q.untagged} untagged` : ''}. ` +
				`Reading them all this year would end ${currentYear} at ${t.other + q.other} to ${t.wm + q.wm}.`
			)
		}
		default:
			return `${plural(n, 'book')} put down for good.`
	}
})
</script>

<template>
  <div class="mx-auto max-w-ledger px-4 pt-30 pb-24 sm:px-8 lg:px-14">
    <div class="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-4">
      <h1 class="font-extralight text-title tracking-display">Books</h1>
      <YearFilter v-if="status === 'read'" v-model="year" :years="years" surface="page" />
    </div>
    <SegmentedControl v-model="status" :options="options" label="List" class="mt-8" />
    <p class="mt-3.5 min-h-6 text-sm tabular-nums">{{ summary }}</p>
    <BookTable :books="list" :status="status" :empty-title="emptyTitle" class="mt-7">
      <template v-if="elsewhere" #empty>{{ elsewhere }}</template>
    </BookTable>
  </div>
</template>
