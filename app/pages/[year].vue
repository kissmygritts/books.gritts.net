<script setup lang="ts">
// The year in review (unlinked, like /bookstores): one year's finished books,
// by the year's goal lens. The top rated, the longest, the fastest
// finishes, the goal split, new authors, and the tracked series finished.
// Any year with a finished book; anything else is a 404.
import type { DotRow } from '@/components/DotRows.vue'
import type { AuthorTag } from '@/lib/book'
import { formatNumber, plural } from '@/lib/format'
import { goalDiff, goalGroups } from '@/lib/goals'
import { inYear, sumPages } from '@/lib/ledger'
import { type Lens, LENSES, midSentence } from '@/lib/lens'
import {
	fastest,
	longest,
	newAuthors,
	REVIEW_TOP,
	seriesFinished,
	topRated,
} from '@/lib/review'
import { readSeries, type SeriesList, seriesLabel } from '@/lib/series'
import { daysOf, pagesOf } from '@/lib/shape'

definePageMeta({
	// The year is read once, so a new year is a new page.
	key: (route) => route.fullPath,
	validate: (route) => /^\d{4}$/.test(String(route.params.year)),
})

const route = useRoute()
const year = +String(route.params.year)

const { all, finished, years, currentYear } = await useLedger()
const goals = await useGoals()
const { data: lists } = await useAsyncData('series', () =>
	queryCollection('series').all(),
)

if (!years.value.includes(year)) {
	throw createError({
		statusCode: 404,
		statusMessage: `No books finished in ${year}`,
		fatal: true,
	})
}

const books = computed(() => finished.value.filter((b) => inYear(b, year)))
const goal = computed(() => goals.value.get(year))
// The year's lens fills every dot on the page; no goal, the default.
const lens = computed(() => goal.value ?? (LENSES[0] as Lens))

const summary = computed(() => {
	const n = books.value.length
	const pages = sumPages(books.value)
	const soFar = year === currentYear ? ', so far' : ''
	return `${plural(n, 'book')} and ${plural(pages, 'page')} in ${year}${soFar}.`
})
useHead({ title: `${year} in review` })
usePageMeta({
	title: `${year} in review`,
	description: summary,
	path: `/${year}`,
})

const top = computed(() => topRated(books.value))
const unrated = computed(() => books.value.filter((b) => !b.rating).length)
const topNote = computed(() => {
	const r = top.value[0]?.rating
	if (!r) return ''
	const left = unrated.value
		? ` ${plural(unrated.value, 'book')} unrated, not counted.`
		: ''
	return `Rated ${r}/8, the year's highest.${left}`
})

const long = computed(() => longest(books.value))
const fast = computed(() => fastest(books.value))
const undated = computed(
	() => books.value.filter((b) => daysOf(b) == null).length,
)
const fastNote = computed(() => {
	const left = undated.value
		? ` ${plural(undated.value, 'book')} with no start date, not counted.`
		: ''
	return `Fewest days from start to finish.${left}`
})
const days = (d: number | null) =>
	d === 0 ? 'Same day' : d == null ? '–' : plural(d, 'day')

const ORDER: AuthorTag[] = ['other', 'wm', 'untagged']
const groups = computed(() => goalGroups(books.value, lens.value))
const goalRows = computed<DotRow[]>(() =>
	ORDER.map((k) => ({
		key: k,
		label: lens.value.label[k],
		sub: plural(groups.value[k].length, 'book'),
		books: groups.value[k],
		lens: lens.value,
	})),
)
const goalNote = computed(() => {
	const l = lens.value.label
	const diff = `${goalDiff(groups.value)}, solid minus ring.`
	if (!goal.value)
		return `No goal in ${year}, so split by white men, the site's default lens. ${diff}`
	const aim =
		lens.value.id === 'wm'
			? 'more books by everyone else than by white men'
			: `more books ${midSentence(l.other)} than ${midSentence(l.wm)}`
	return `The goal in ${year}: ${aim}. ${diff}`
})

const fresh = computed(() => newAuthors(all.value, books.value, year))
const authorRows = computed<DotRow[]>(() => [
	{
		key: 'first',
		label: 'First read',
		sub: plural(fresh.value.first.length, 'book'),
		books: fresh.value.first,
		lens: lens.value,
	},
	{
		key: 'again',
		label: 'Read before',
		sub: plural(fresh.value.again.length, 'book'),
		books: fresh.value.again,
		lens: lens.value,
	},
])
const authorNote = computed(() => {
	const f = fresh.value
	return `${formatNumber(f.names.length)} of ${plural(f.all, 'author')} read for the first time: ${f.names.join(', ')}.`
})

const series = computed(() =>
	seriesFinished(
		readSeries(all.value, (lists.value ?? []) as SeriesList[]),
		year,
	),
)
const seriesRows = computed<DotRow[]>(() =>
	series.value.map((g) => ({
		key: g.name,
		label: seriesLabel(g.name),
		sub: plural(g.all?.length ?? 0, 'book'),
		books: g.all ?? [],
		ordered: true,
		lens: lens.value,
	})),
)
</script>

<template>
  <div class="mx-auto max-w-ledger px-4 pt-30 pb-24 sm:px-8 lg:px-14">
    <h1 class="font-extralight text-title tracking-display">{{ year }} in review</h1>
    <p class="mt-3.5 text-sm tabular-nums">{{ summary }}</p>
    <DotLegend class="mt-6" :labels="lens.label" />

    <section class="mt-12" aria-labelledby="review-top">
      <h2 id="review-top" class="font-normal text-heading">
        Top rated <span class="text-muted-foreground tabular-nums">{{ top.length }}</span>
      </h2>
      <template v-if="top.length">
        <p class="mt-1 text-sm">{{ topNote }}</p>
        <ReviewBooks :books="top" :lens="lens" class="mt-5">
          <template #end="{ book }"><RatingBadge :rating="book.rating" /></template>
        </ReviewBooks>
      </template>
      <EmptyState v-else title="Nothing rated" />
    </section>

    <section class="mt-12" aria-labelledby="review-long">
      <h2 id="review-long" class="font-normal text-heading">
        Longest <span class="text-muted-foreground tabular-nums">{{ long.length }}</span>
      </h2>
      <template v-if="long.length">
        <p class="mt-1 text-sm">The {{ REVIEW_TOP }} books with the most pages.</p>
        <ReviewBooks :books="long" :lens="lens" class="mt-5">
          <template #end="{ book }">{{ plural(pagesOf(book) ?? 0, 'page') }}</template>
        </ReviewBooks>
      </template>
      <EmptyState v-else title="No page counts" />
    </section>

    <section class="mt-12" aria-labelledby="review-fast">
      <h2 id="review-fast" class="font-normal text-heading">
        Fastest finish <span class="text-muted-foreground tabular-nums">{{ fast.length }}</span>
      </h2>
      <template v-if="fast.length">
        <p class="mt-1 text-sm">{{ fastNote }}</p>
        <ReviewBooks :books="fast" :lens="lens" class="mt-5">
          <template #end="{ book }">{{ days(daysOf(book)) }}</template>
        </ReviewBooks>
      </template>
      <EmptyState v-else title="No start dates" />
    </section>

    <section class="mt-12" aria-labelledby="review-goal">
      <h2 id="review-goal" class="font-normal text-heading">
        {{ goal ? 'The goal' : 'White men' }} <span class="text-muted-foreground tabular-nums">{{ books.length }}</span>
      </h2>
      <p class="mt-1 text-sm">{{ goalNote }}</p>
      <DotRows :rows="goalRows" class="mt-6" />
    </section>

    <section class="mt-12" aria-labelledby="review-authors">
      <h2 id="review-authors" class="font-normal text-heading">
        New authors <span class="text-muted-foreground tabular-nums">{{ fresh.names.length }}</span>
      </h2>
      <template v-if="fresh.names.length">
        <p class="mt-1 max-w-prose text-sm">{{ authorNote }}</p>
        <DotRows :rows="authorRows" class="mt-6" />
      </template>
      <EmptyState v-else title="No new authors">Every author this year was read before.</EmptyState>
    </section>

    <section class="mt-12" aria-labelledby="review-series">
      <h2 id="review-series" class="font-normal text-heading">
        Series finished <span class="text-muted-foreground tabular-nums">{{ seriesRows.length }}</span>
      </h2>
      <p class="mt-1 text-sm">Tracked series whose last unread book I finished in {{ year }}.</p>
      <DotRows v-if="seriesRows.length" :rows="seriesRows" class="mt-6" />
      <EmptyState v-else :title="`No series finished in ${year}`" />
    </section>
  </div>
</template>
