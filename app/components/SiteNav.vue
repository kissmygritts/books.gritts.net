<script setup lang="ts">
// Page links, upper right: plain words, the current page medium weight,
// then the search button (only where search does something: `/` and /books;
// the `/` key opens it too, <SiteSearch> below the nav) and the palette
// button. Ink is currentColor, so it works on either surface.
// At the top of every page, scrolling away with it: fixed, it covered
// content on small screens.
import { Palette, Search } from '@lucide/vue'

const LINKS = [
	{ to: '/', label: 'Home' },
	{ to: '/books', label: 'Books' },
	{ to: '/authors', label: 'Authors' },
	{ to: '/series', label: 'Series' },
]
const route = useRoute()
const { label, next } = usePalette()

const search = useSearch()
const searchable = computed(() => SEARCH_PATHS.includes(route.path))
const searchButton = ref<HTMLButtonElement>()
watch(() => route.path, search.close)

function toggle() {
	if (search.open.value) search.close()
	else search.open.value = true
}
function onClosed() {
	searchButton.value?.focus()
}
// `/` opens search, unless typing somewhere.
function onKey(e: KeyboardEvent) {
	if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
	if (!searchable.value || search.open.value) return
	const t = e.target as HTMLElement | null
	if (t?.closest('input, textarea, select, [contenteditable]')) return
	e.preventDefault()
	search.open.value = true
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <nav
    aria-label="Site"
    class="absolute top-4 right-4 z-50 flex items-center gap-5 text-sm sm:top-6 sm:right-8 lg:right-14"
  >
    <NuxtLink
      v-for="l in LINKS"
      :key="l.to"
      :to="l.to"
      :aria-current="route.path === l.to ? 'page' : undefined"
      class="underline-offset-4 hover:underline"
      :class="route.path === l.to && 'font-medium'"
    >
      {{ l.label }}
    </NuxtLink>
    <button
      v-if="searchable"
      ref="searchButton"
      type="button"
      class="grid size-6 cursor-pointer place-items-center rounded-full opacity-80 hover:opacity-100"
      :class="search.open.value && 'opacity-100'"
      aria-label="Search books"
      title="Search (/)"
      aria-keyshortcuts="/"
      :aria-expanded="search.open.value"
      aria-controls="site-search"
      @click="toggle"
    >
      <Search class="size-4" :stroke-width="1.75" />
    </button>
    <button
      type="button"
      class="grid size-6 cursor-pointer place-items-center rounded-full opacity-80 hover:opacity-100"
      :aria-label="`Color: ${label}. Next color`"
      :title="`Color: ${label}`"
      @click="next"
    >
      <Palette class="size-4" :stroke-width="1.75" />
    </button>
  </nav>
  <SiteSearch v-if="searchable && search.open.value" @close="onClosed" />
</template>
