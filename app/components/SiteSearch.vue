<script setup lang="ts">
// The search field, opened from <SiteNav>'s search button or the `/` key,
// under the nav on the pages where it does something. On `/` it is a
// combobox: typing fades the grid's other dots and lists the matches
// (newest first, the first few); choosing one pins its book card on the
// grid. On /books typing filters the table, so there is no list. The count
// line under the field says what the fade shows. Escape closes it.
import {
	ComboboxAnchor,
	ComboboxContent,
	ComboboxInput,
	ComboboxItem,
	ComboboxPortal,
	ComboboxRoot,
	ComboboxViewport,
} from 'reka-ui'
import type { Book } from '@/lib/book'
import { byFinishDesc } from '@/lib/derive'
import { authorList, plural } from '@/lib/format'

const LIST_MAX = 8

const emit = defineEmits<{ close: [] }>()
const route = useRoute()
const { query, matches, pick, close } = useSearch()
const { all, finished, reading } = useLedgerBooks()
const { lens } = useLens()

const home = computed(() => route.path === '/')
// What the page shows: the grid's dots on `/`, every book on /books.
const scope = computed<Book[]>(() =>
	home.value
		? [...reading.value, ...[...finished.value].sort(byFinishDesc)]
		: all.value,
)
const found = computed(() => scope.value.filter(matches.value))
const listOpen = ref(false)
const status = computed(() => {
	if (!query.value.trim()) return ''
	const n = found.value.length
	return n ? `${plural(n, 'book')} ${n === 1 ? 'matches' : 'match'}` : 'No books match'
})
function when(b: Book) {
	if (b.status === 'reading') return 'Reading'
	return b.finished_at?.slice(0, 4) ?? ''
}

onMounted(() => document.getElementById('site-search')?.focus())

function onPick(b: Book) {
	pick(b.slug)
	listOpen.value = false
}
function onEscape() {
	close()
	emit('close')
}
</script>

<template>
  <div
    role="search"
    class="absolute top-14 right-4 left-4 z-50 sm:top-16 sm:right-8 sm:left-auto sm:w-96 lg:right-14"
    :class="home ? 'bg-field' : 'bg-background'"
  >
    <label for="site-search" class="sr-only">Search books by title, author or series</label>
    <ComboboxRoot
      v-if="home"
      :open="listOpen && !!found.length"
      ignore-filter
      :reset-search-term-on-blur="false"
      :reset-search-term-on-select="false"
      @update:open="(v: boolean) => (listOpen = v)"
    >
      <ComboboxAnchor>
        <ComboboxInput
          id="site-search"
          v-model="query"
          placeholder="Title, author or series"
          class="w-full border-current border-b bg-transparent py-1 text-sm outline-none placeholder:text-current/60 focus-visible:border-b-2 focus-visible:pb-0.75"
          @keydown.esc="onEscape"
        />
      </ComboboxAnchor>
      <ComboboxPortal>
        <ComboboxContent
          position="popper"
          side="bottom"
          align="start"
          :side-offset="32"
          :collision-padding="16"
          class="z-50 w-(--reka-combobox-trigger-width) overflow-hidden rounded-3xl bg-field-card text-field-foreground motion-safe:animate-in motion-safe:fade-in-0"
        >
          <ComboboxViewport class="max-h-96 p-2">
            <ComboboxItem
              v-for="b in found.slice(0, LIST_MAX)"
              :key="b.slug"
              :value="b.slug"
              :text-value="b.title"
              class="flex cursor-pointer select-none items-center gap-3 rounded-2xl px-3 py-2 outline-none data-highlighted:bg-current/15"
              @select="onPick(b)"
            >
              <BookDot :tag="lens.tag(b)" size="sm" />
              <span class="min-w-0 flex-1">
                <span class="block truncate">{{ b.title }}</span>
                <span class="block truncate text-meta text-field-foreground/75">{{ authorList(b.author) }}</span>
              </span>
              <span class="text-meta tabular-nums">{{ when(b) }}</span>
            </ComboboxItem>
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
    <input
      v-else
      id="site-search"
      v-model="query"
      type="text"
      autocomplete="off"
      placeholder="Title, author or series"
      class="w-full border-current border-b bg-transparent py-1 text-sm outline-none placeholder:text-current/60 focus-visible:border-b-2 focus-visible:pb-0.75"
      @keydown.esc="onEscape"
    />
    <p class="mt-1.5 min-h-5 text-meta tabular-nums" aria-live="polite">{{ status }}</p>
  </div>
</template>
