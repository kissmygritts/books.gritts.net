<script setup lang="ts">
// Authors: everyone read AUTHOR_MIN_BOOKS times or more, every year, one
// row of dots each. Undated read books count; a co-written book counts for
// each of its authors. An author with a bibliography in content/authors/
// shows all of it in publication order, unread books as dotted rings.
import { AUTHOR_MIN_BOOKS, type Bibliography, readAuthors } from '@/lib/authors'
import { plural } from '@/lib/format'
import { avgRating, fixed1 } from '@/lib/ledger'

useHead({ title: 'Authors' })

const { all } = await useLedger()
const { data: bibliographies } = await useAsyncData('authors', () =>
	queryCollection('authors').all(),
)

const rows = computed(() =>
	readAuthors(all.value, (bibliographies.value ?? []) as Bibliography[]).map(
		(g) => {
			const avg = fixed1(avgRating(g.read))
			const rating = avg ? `, avg ${avg}/8` : ''
			return g.all
				? {
						key: g.name,
						label: g.name,
						sub: `${g.read.length} of ${plural(g.all.length, 'book')} read${rating}`,
						books: g.all,
						ordered: true,
					}
				: {
						key: g.name,
						label: g.name,
						sub: `${plural(g.read.length, 'book')}${rating}`,
						books: g.read,
					}
		},
	),
)
const summary = computed(
	() =>
		`${plural(rows.value.length, 'author')}: everyone I've read ${AUTHOR_MIN_BOOKS} or more times, and those I'm reading through. Most read first.`,
)
usePageMeta({ title: 'Authors', description: summary, path: '/authors' })
</script>

<template>
  <div class="mx-auto max-w-ledger px-4 pt-30 pb-24 sm:px-8 lg:px-14">
    <h1 class="font-extralight text-title tracking-display">Authors</h1>
    <p class="mt-3.5 text-sm tabular-nums">{{ summary }}</p>
    <DotLegend class="mt-6" unread />
    <DotRows v-if="rows.length" :rows="rows" class="mt-10" />
    <EmptyState v-else title="No authors yet" class="mt-10" />
  </div>
</template>
