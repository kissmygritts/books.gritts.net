<script setup lang="ts">
// Bookstores: the independent bookstores I buy from, one row of dots each, in
// the order bought. Books not yet read are dotted rings.
import type { DotRow } from '@/components/DotRows.vue'
import { plural } from '@/lib/format'
import { readStores, type StoreGroup, type StoreList } from '@/lib/stores'
import { isStarted } from '@/lib/tracked'

useHead({ title: 'Bookstores' })

const { all } = await useLedger()
const { data: lists } = await useAsyncData('stores', () =>
	queryCollection('stores').all(),
)

const groups = computed(() =>
	readStores((lists.value ?? []) as StoreList[], all.value),
)

function row(g: StoreGroup): DotRow {
	const n = g.books.length
	const read = g.books.filter(isStarted).length
	const city = g.store.city ? `${g.store.city}, ` : ''
	return {
		key: g.store.name,
		label: g.store.name,
		sub: `${city}${plural(n, 'book')}, ${read} read`,
		books: g.books,
		ordered: true,
	}
}

const rows = computed(() => groups.value.map(row))
const bought = computed(() =>
	groups.value.reduce((n, g) => n + g.books.length, 0),
)
const summary = computed(
	() =>
		`${plural(bought.value, 'book')} bought from ${plural(groups.value.length, 'independent bookstore')}. Most recent visit first, books in the order bought.`,
)
usePageMeta({ title: 'Bookstores', description: summary, path: '/bookstores' })
</script>

<template>
  <div class="mx-auto max-w-ledger px-4 pt-30 pb-24 sm:px-8 lg:px-14">
    <h1 class="font-extralight text-title tracking-display">Bookstores</h1>
    <p class="mt-3.5 text-sm tabular-nums">{{ summary }}</p>
    <template v-if="rows.length">
      <StoreMap :stores="groups" class="mt-12" />
      <DotLegend class="mt-24" unread />
      <DotRows :rows="rows" class="mt-8" />
    </template>
    <EmptyState v-else title="No bookstores yet" class="mt-10" />
  </div>
</template>
