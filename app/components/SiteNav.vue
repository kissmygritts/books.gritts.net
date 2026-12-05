<script setup lang="ts">
// Upper right: Home, always a plain link, then the search button (only
// where search does something: `/` and /books; the `/` key opens it too,
// <SiteSearch> below the nav), then the menu: every other page, the
// current one medium weight, and "Cycle theme" (the next field palette;
// the menu stays open, to keep cycling). Ink is currentColor, so it works
// on either surface. At the top of every page, scrolling away with it:
// fixed, it covered content on small screens.
import { Menu, Palette, Search } from '@lucide/vue'
import {
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuPortal,
	DropdownMenuRoot,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from 'reka-ui'

const PAGES = [
	{ to: '/books', label: 'Books' },
	{ to: '/authors', label: 'Authors' },
	{ to: '/series', label: 'Series' },
	{ to: '/bookstores', label: 'Bookstores' },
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
      to="/"
      :aria-current="route.path === '/' ? 'page' : undefined"
      class="underline-offset-4 hover:underline"
      :class="route.path === '/' && 'font-medium'"
    >
      Home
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
    <DropdownMenuRoot :modal="false">
      <DropdownMenuTrigger
        class="grid size-6 cursor-pointer place-items-center rounded-full opacity-80 hover:opacity-100 aria-expanded:opacity-100"
        aria-label="Menu"
      >
        <Menu class="size-4" :stroke-width="1.75" />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent
          side="bottom"
          align="end"
          :side-offset="8"
          :collision-padding="16"
          class="z-50 w-52 rounded-3xl bg-field-card p-2 text-field-foreground motion-safe:animate-in motion-safe:fade-in-0"
        >
          <DropdownMenuItem
            v-for="p in PAGES"
            :key="p.to"
            as-child
          >
            <NuxtLink
              :to="p.to"
              :aria-current="route.path === p.to ? 'page' : undefined"
              class="flex cursor-pointer select-none rounded-full px-3 py-1.5 text-sm text-field-foreground/75 outline-none data-highlighted:bg-current/15 data-highlighted:text-field-foreground"
              :class="route.path === p.to && 'font-medium text-field-foreground'"
            >
              {{ p.label }}
            </NuxtLink>
          </DropdownMenuItem>
          <DropdownMenuSeparator class="mx-3 my-2 border-current/20 border-t" />
          <DropdownMenuItem
            :title="`Color: ${label}`"
            class="flex cursor-pointer select-none items-center gap-2.5 rounded-full px-3 py-1.5 text-sm text-field-foreground/75 outline-none data-highlighted:bg-current/15 data-highlighted:text-field-foreground"
            @select.prevent="next"
          >
            <Palette class="size-4" :stroke-width="1.75" aria-hidden="true" />
            Cycle theme
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </nav>
  <SiteSearch v-if="searchable && search.open.value" @close="onClosed" />
</template>
