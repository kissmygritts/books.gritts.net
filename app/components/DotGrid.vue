<script setup lang="ts">
// The home grid: every finished book as one dot, left to right and top to
// bottom by finish date, after the books being read (first, pulsing; not in
// the title's count), and an optional line after the legend, from `sm` up (the slot). Pointing at a dot,
// clicking it, or stepping with the arrow keys opens its book card; a
// screen reader hears the book through a hidden live caption. While the
// nav's search has a query, dots that don't match fade (`faded`; the search
// says how many match), and a book chosen there gets its card pinned.
import type { Book } from '@/lib/book'

const props = defineProps<{
	books: Book[]
	/** Books being read now, shown first with a slow pulse. */
	reading?: Book[]
	/** The span's last year; the latest finish when unset. */
	until?: number
}>()

// How the dots are filled; the legend's button cycles it.
const { lens } = useLens()
const dots = computed(() => [...(props.reading ?? []), ...props.books])
const nReading = computed(() => props.reading?.length ?? 0)
const tags = computed(() => dots.value.map(lens.value.tag))
const ariaLabel = computed(() => {
	const l = lens.value.label
	const r = nReading.value
	const now = r ? ` The first ${r === 1 ? 'dot pulses: a book' : `${r} pulse: books`} being read now.` : ''
	return `Every finished book, one dot each, in the order finished.${now} Solid: ${l.other}. Ring: ${l.wm}. Small dot: ${l.untagged}. Use the arrow keys to step through them.`
})

// About 3:1 when there is room; narrower screens reflow to fewer columns.
const cols = computed(() => Math.ceil(Math.sqrt(dots.value.length * 3)))
const active = ref(-1)
const focused = ref(false)
const grid = ref<HTMLElement>()
const book = computed(() => dots.value[active.value] ?? null)
const card = useBookCard()

const search = useSearch()
const faded = computed(() =>
	search.active.value ? dots.value.map((b) => !search.matches.value(b)) : [],
)
watch(search.picked, (p) => {
	if (!p) {
		active.value = -1
		return card.close()
	}
	const i = dots.value.findIndex((b) => b.slug === p.slug)
	const el = grid.value?.children[i] as HTMLElement | undefined
	const b = dots.value[i]
	if (!el || !b) return
	const r = el.getBoundingClientRect()
	if (r.top < 0 || r.bottom > innerHeight) {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
		;(el.closest('section') ?? el).scrollIntoView({
			behavior: reduce ? 'auto' : 'smooth',
			block: 'start',
		})
	}
	active.value = i
	card.show(b, el, 0, true)
})

// Years spanned by recorded finishes, newest first like the dots, e.g. "2026–2011".
const span = computed(() => {
	const ys = props.books.map((b) => b.finished_at?.slice(0, 4)).filter(Boolean) as string[]
	if (!ys.length) return ''
	ys.sort()
	const lo = ys[0]
	const hi = String(props.until ?? ys[ys.length - 1])
	return lo === hi ? lo : `${hi}–${lo}`
})

// Columns actually rendered: dots sharing the first row's top edge.
function renderedCols(): number {
	const kids = grid.value?.children
	if (!kids?.length) return 1
	const top = (kids[0] as HTMLElement).offsetTop
	let n = 0
	while (n < kids.length && (kids[n] as HTMLElement).offsetTop === top) n++
	return Math.max(1, n)
}

function onFocus() {
	focused.value = true
	if (active.value < 0) active.value = dots.value.length - 1
}
function onBlur() {
	focused.value = false
	active.value = -1
}
function onLeave() {
	if (!focused.value) active.value = -1
}

function onKey(e: KeyboardEvent) {
	const last = dots.value.length - 1
	const from = Math.max(0, active.value)
	const step: Record<string, number> = {
		ArrowRight: 1,
		ArrowLeft: -1,
		ArrowDown: renderedCols(),
		ArrowUp: -renderedCols(),
	}
	let next: number | undefined
	if (e.key === 'Home') next = 0
	else if (e.key === 'End') next = last
	else if (e.key in step) next = from + (step[e.key] ?? 0)
	if (next === undefined) return
	e.preventDefault()
	active.value = Math.min(last, Math.max(0, next))
	const el = grid.value?.children[active.value]
	const b = dots.value[active.value]
	if (el && b) card.show(b, el as HTMLElement, 0)
}
</script>

<template>
  <div class="grid min-h-svh content-start px-4 pt-16 pb-14 sm:content-center sm:px-16 sm:pt-16">
    <div class="w-dot-grid mx-auto" :style="{ '--cols': cols }">
      <header class="mb-10">
        <h1 class="font-extralight text-title tracking-display tabular-nums">
          {{ books.length }} Books
        </h1>
        <p class="mt-1 tabular-nums">
          One dot for every book I've read, newest first<template v-if="span">, {{ span }}</template>.
        </p>
      </header>
      <div
        ref="grid"
        tabindex="0"
        role="group"
        :aria-label="ariaLabel"
        class="dot-grid rounded-sm outline-offset-12"
        @focus="onFocus"
        @blur="onBlur"
        @keydown="onKey"
        @mouseleave="onLeave"
      >
        <BookDot
          v-for="(b, i) in dots"
          :key="b.slug"
          size="grid"
          :tag="tags[i]"
          :class="[
            'dot-delay hover:outline-2 hover:outline-current hover:outline-offset-3',
            i < nReading ? 'motion-safe:animate-reading' : 'motion-safe:animate-dot-in',
            i === active && 'outline-2 outline-current outline-offset-3',
            faded[i] && 'faded',
          ]"
          :style="{ '--i': i }"
          @mouseenter="active = i"
          @click="active = i"
          v-on="card.on(b)"
        />
      </div>
      <BookCardPopover :card="card" />
      <div class="mt-10 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 text-sm">
        <DotLegend />
        <p v-if="$slots.default" class="hidden sm:block"><slot /></p>
      </div>
      <p class="sr-only" aria-live="polite">
        <BookCaption v-if="book" :book="book" />
      </p>
    </div>
  </div>
</template>
