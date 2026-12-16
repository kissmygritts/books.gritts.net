<script setup lang="ts">
// Related books: a sentence whose end is a picker of this book's shared
// facts (<FactSelect>), over every finished book's dot. The books sharing
// the picked fact stay lit (the rest get `faded`); a lit dot's card links
// to its book. The arrow keys step through the lit dots, Enter opens one.
// This book's dot stays lit and outlined; not finished, it comes first as
// an unread ring. The dots keep the white-men tag, like the book card,
// since here the fact does the sorting.
import type { Book } from '@/lib/book'
import type { BookPage } from '@/composables/useBook'
import { authorList } from '@/lib/format'
import { openingFact } from '@/lib/kin'
import { LENSES } from '@/lib/lens'

const props = defineProps<{ page: BookPage }>()

const picked = ref(openingFact(props.page.facts))
const fact = computed(
	() => props.page.facts.find((f) => f.key === picked.value) ?? null,
)
const lit = computed(() => new Set(fact.value?.kin))
const count = computed(() => {
	const n = fact.value?.kin.length ?? 0
	return `${n} other ${n === 1 ? 'book' : 'books'}`
})
// The cards' books, the same order as the dots; fetched once for every page.
const cards = useState<Book[] | null>('shelf', () => null)
onMounted(async () => {
	cards.value ??= await $fetch<Book[]>('/shelf.json').catch(() => null)
})
const card = useBookCard()
const on = (i: number) => {
	const b = cards.value?.[i]
	return b ? card.on(b) : {}
}

// Arrow keys, like the home grid, but only through the related books.
const grid = ref<HTMLElement>()
const active = ref(-1)
const current = computed(() => cards.value?.[active.value] ?? null)
watch(picked, () => {
	active.value = -1
	card.close()
})
function onKey(e: KeyboardEvent) {
	const kin = fact.value?.kin ?? []
	if (e.key === 'Enter' && current.value) {
		navigateTo(`/books/${current.value.slug}`)
		return
	}
	const at = kin.indexOf(active.value)
	const last = kin.length - 1
	const to: Record<string, number> = {
		ArrowRight: at + 1,
		ArrowDown: at + 1,
		ArrowLeft: at - 1,
		ArrowUp: at - 1,
		Home: 0,
		End: last,
	}
	if (!(e.key in to) || last < 0) return
	e.preventDefault()
	const i = kin[Math.min(last, Math.max(0, to[e.key] as number))] as number
	active.value = i
	const b = cards.value?.[i]
	const el = grid.value?.querySelector(`[data-i="${i}"]`)
	if (b && el) card.show(b, el, 0)
}
const key = (LENSES[0] as (typeof LENSES)[number]).label
</script>

<template>
  <section aria-label="Related books">
    <div v-if="fact && picked" class="flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span aria-live="polite">{{ count }}</span>
      <FactSelect v-model="picked" :facts="page.facts" />
    </div>
    <p v-else>No finished book shares a fact with this one yet.</p>
    <div
      ref="grid"
      tabindex="0"
      role="group"
      :aria-label="`Every finished book, one dot each, newest first. ${fact ? `Lit: ${count} ${fact.phrase}. Use the arrow keys to step through them, Enter to open one.` : ''}`"
      class="dot-grid mt-8 rounded-sm outline-offset-12"
      @keydown="onKey"
      @blur="active = -1"
    >
      <span v-if="page.index < 0" class="rounded-full outline-2 outline-current outline-offset-3">
        <BookDot size="grid" unread class="size-full" />
      </span>
      <BookDot
        v-for="(t, i) in page.dots"
        :key="i"
        size="grid"
        :tag="t"
        :data-i="i"
        :class="[
          'hover:outline-2 hover:outline-current hover:outline-offset-3',
          i === page.index || i === active ? 'outline-2 outline-current outline-offset-3' : !lit.has(i) && 'faded',
        ]"
        v-on="on(i)"
      />
    </div>
    <BookCardPopover :card="card" />
    <p class="sr-only" aria-live="polite">
      <template v-if="current">{{ current.title }} by {{ authorList(current.author) }}</template>
    </p>
    <DotLegend class="mt-8" :labels="key" />
  </section>
</template>
