<script setup lang="ts">
// Series: every series with SERIES_MIN_BOOKS read books or more, every
// year, one row of dots each in series order. Undated read books count. A
// series with a volume list in content/series/ shows every volume, unread
// ones as dotted rings, and sorts under Finished or Reading; the rest wait
// under Not fully tracked until they get a list.
import type { DotRow } from '@/components/DotRows.vue'
import { plural } from '@/lib/format'
import { avgRating, fixed1 } from '@/lib/ledger'
import {
	readSeries,
	SERIES_MIN_BOOKS,
	type SeriesGroup,
	type SeriesList,
	seriesLabel,
} from '@/lib/series'

useHead({ title: 'Series' })

const { all } = await useLedger()
const { data: lists } = await useAsyncData('series', () =>
	queryCollection('series').all(),
)

const groups = computed(() =>
	readSeries(all.value, (lists.value ?? []) as SeriesList[]),
)

function row(g: SeriesGroup): DotRow {
	const avg = fixed1(avgRating(g.read))
	const rating = avg ? `, avg ${avg}/8` : ''
	const n = g.read.length
	const sub = !g.all
		? `${plural(n, 'book')} read`
		: g.finished
			? `All ${plural(g.all.length, 'book')} read`
			: `${n} of ${plural(g.all.length, 'book')} read`
	return {
		key: g.name,
		label: seriesLabel(g.name),
		sub: sub + rating,
		books: g.all ?? g.read,
		ordered: true,
	}
}

const sections = computed(() =>
	[
		{
			key: 'finished',
			title: 'Finished',
			of: (g: SeriesGroup) => !!g.finished,
		},
		{
			key: 'reading',
			title: 'Reading',
			of: (g: SeriesGroup) => !!g.all && !g.finished,
		},
		{
			key: 'untracked',
			title: 'Not fully tracked',
			of: (g: SeriesGroup) => !g.all,
		},
	]
		.map((s) => ({
			key: s.key,
			title: s.title,
			rows: groups.value.filter(s.of).map(row),
		}))
		.filter((s) => s.rows.length),
)
const summary = computed(
	() =>
		`${plural(groups.value.length, 'series', 'series')}: every series I've read ${SERIES_MIN_BOOKS} or more books of, and those I'm reading through. Most read first.`,
)
usePageMeta({ title: 'Series', description: summary, path: '/series' })
</script>

<template>
  <div class="mx-auto max-w-ledger px-4 pt-30 pb-24 sm:px-8 lg:px-14">
    <h1 class="font-extralight text-title tracking-display">Series</h1>
    <p class="mt-3.5 text-sm tabular-nums">{{ summary }}</p>
    <DotLegend class="mt-6" unread />
    <section v-for="s in sections" :key="s.key" class="mt-12" :aria-labelledby="`series-${s.key}`">
      <h2 :id="`series-${s.key}`" class="font-normal text-heading">
        {{ s.title }} <span class="text-muted-foreground tabular-nums">{{ s.rows.length }}</span>
      </h2>
      <DotRows :rows="s.rows" class="mt-6" />
    </section>
    <EmptyState v-if="!sections.length" title="No series yet" class="mt-10" />
  </div>
</template>
