<script setup lang="ts">
// Where the stores are, in two fixed views. The US: state outlines as
// faint hairlines, each city with stores a dot (nearby cities share one,
// see lib/metro.ts); click a city to open it.
// A city: every street (public/geo/streets/<slug>.quantized.json, from
// `npm run streets`, already projected: see scripts/quantize.ts), faint,
// main roads and freeways heavier, no labels, each store a dot. A store or
// city dot is the one mark here that isn't a book: solid, named below.
// A city dot opens the city. A store dot opens a <PlaceCard> of its books
// on hover, click or focus, as on <PlaceMap>; a click pins it. A store without lat / lng is
// left off. Ink is currentColor; data loads after mount, like <PlaceMap>.
import { onKeyStroke } from '@vueuse/core'
import { geoAlbersUsa, geoPath } from 'd3-geo'
import type { FeatureCollection, Geometry } from 'geojson'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import type { Place } from '@/components/PlaceCard.vue'
import type { Book } from '@/lib/book'
import { plural } from '@/lib/format'
import { type BBox, fitMercator } from '@/lib/mercator'
import { groupMetros } from '@/lib/metro'
import { citySlug, type StoreGroup } from '@/lib/stores'

const props = defineProps<{ stores: StoreGroup[] }>()

const W = 960
const H = 600

interface Streets {
	city: string
	attribution: string
	bbox: BBox
	width: number
	height: number
	/** Steps per pixel: the viewBox is width × height times this. */
	scale: number
	/** Each street [x0, y0, dx1, dy1, ...]; see scripts/quantize.ts. */
	freeway: number[][]
	major: number[][]
	minor: number[][]
}

interface City {
	name: string
	lng: number
	lat: number
	stores: StoreGroup[]
	books: Book[]
}

const cities = computed<City[]>(() =>
	groupMetros(
		props.stores.flatMap((group) => {
			const { city, lat, lng } = group.store
			return city && lat != null && lng != null
				? [{ city, lat, lng, group }]
				: []
		}),
	).map((m) => {
		const stores = m.stores.map((s) => s.group)
		return { ...m, stores, books: stores.flatMap((g) => g.books) }
	}),
)

const states = shallowRef<FeatureCollection<Geometry> | null>(null)
const streets = shallowRef<Streets | null>(null)
const failed = ref(false)
const open = ref<string | null>(null)

onMounted(async () => {
	try {
		const t = await $fetch<Topology>('/geo/us-states-10m.json')
		states.value = feature(
			t,
			t.objects.states as never,
		) as unknown as FeatureCollection<Geometry>
	} catch {
		failed.value = true
	}
})

async function show(city: string | null) {
	card.close()
	open.value = city
	streets.value = null
	if (!city) return
	try {
		streets.value = await $fetch<Streets>(
			`/geo/streets/${citySlug(city)}.quantized.json`,
		)
	} catch {
		failed.value = true
	}
}

const city = computed(() => cities.value.find((c) => c.name === open.value))

interface Mark {
	key: string
	label: string
	/** Position in the viewBox, as a share of W and H. */
	x: number
	y: number
	books: Book[]
	city?: string
}

const model = computed(() => {
	const c = city.value
	if (c) {
		const st = streets.value
		if (!st) return null
		// A relative lineto takes the file's steps as they are.
		const lines = (ls: number[][]) =>
			ls.map(([x, y, ...d]) => `M${x} ${y}l${d.join(' ')}`).join('')
		const proj = fitMercator(st.bbox, st.width, st.height)
		const marks: Mark[] = c.stores.flatMap((g) => {
			const [x, y] = proj(g.store.lng ?? 0, g.store.lat ?? 0)
			// Outside the streets file's box: it needs `npm run streets` again.
			if (x < 0 || y < 0 || x > st.width || y > st.height) return []
			return [
				{
					key: g.store.name,
					label: g.store.name,
					x: x / st.width,
					y: y / st.height,
					books: g.books,
				},
			]
		})
		return {
			viewBox: `0 0 ${st.width * st.scale} ${st.height * st.scale}`,
			freeway: lines(st.freeway),
			major: lines(st.major),
			minor: lines(st.minor),
			outlines: '',
			marks,
		}
	}
	const fc = states.value
	if (!fc) return null
	const proj = geoAlbersUsa().fitExtent(
		[
			[2, 2],
			[W - 2, H - 2],
		],
		fc,
	)
	const marks: Mark[] = cities.value.flatMap((x) => {
		const p = proj([x.lng, x.lat])
		return p
			? [
					{
						key: x.name,
						label: x.name,
						x: p[0] / W,
						y: p[1] / H,
						books: x.books,
						city: x.name,
					},
				]
			: []
	})
	return {
		viewBox: `0 0 ${W} ${H}`,
		freeway: '',
		major: '',
		minor: '',
		outlines: geoPath(proj)(fc) ?? '',
		marks,
	}
})

const label = computed(() => {
	const c = city.value
	const list = (model.value?.marks ?? []).map(
		(m) => `${m.label} ${plural(m.books.length, 'book')}`,
	)
	return c
		? `Streets of ${c.name} with its bookstores: ${list.join(', ')}`
		: `US states with the cities I buy books in: ${list.join(', ')}`
})

const card = usePopupCard<Place>()
const place = (m: Mark): Place => ({
	name: m.label,
	books: m.books,
	unread: true,
})
const active = computed(() => card.item.value?.name)
function on(m: Mark) {
	const city = m.city
	if (city) return { click: () => show(city) }
	const h = card.on(place(m))
	return {
		...h,
		focus: (e: FocusEvent) =>
			card.show(place(m), e.currentTarget as Element, 0),
		blur: () => card.hide(),
	}
}

onKeyStroke('Escape', () => {
	if (open.value && !card.item.value) show(null)
})
</script>

<template>
  <p v-if="failed" class="font-extralight text-verdict">Map unavailable.</p>
  <div v-else class="grid gap-4">
    <nav aria-label="Map" class="flex items-center gap-5 text-sm">
      <button
        type="button"
        class="cursor-pointer underline-offset-4 hover:underline"
        :class="!city && 'font-medium'"
        :aria-current="!city ? 'page' : undefined"
        @click="show(null)"
      >
        United States
      </button>
      <template v-if="city">
        <span aria-hidden="true" class="-mx-3 opacity-50">/</span>
        <span class="font-medium" aria-current="page">{{ city.name }}</span>
      </template>
    </nav>
    <div class="relative">
      <svg
        :viewBox="model?.viewBox ?? `0 0 ${W} ${H}`"
        class="block h-auto w-full"
        role="img"
        :aria-label="label"
        :aria-busy="!model"
      >
        <path
          v-if="model?.outlines"
          :d="model.outlines"
          fill="none"
          stroke-width="1"
          stroke-opacity="0.3"
          vector-effect="non-scaling-stroke"
          class="stroke-current"
        />
        <path
          v-if="model?.minor"
          :d="model.minor"
          fill="none"
          stroke-width="0.75"
          stroke-opacity="0.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
          class="stroke-current"
        />
        <path
          v-if="model?.major"
          :d="model.major"
          fill="none"
          stroke-width="1.25"
          stroke-opacity="0.45"
          stroke-linecap="round"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
          class="stroke-current"
        />
        <path
          v-if="model?.freeway"
          :d="model.freeway"
          fill="none"
          stroke-width="2"
          stroke-opacity="0.45"
          stroke-linecap="round"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
          class="stroke-current"
        />
      </svg>
      <!-- A dot centered on its point, the name hanging below. A ring of
           background knocks the streets out behind it. -->
      <button
        v-for="m in model?.marks"
        :key="m.key"
        type="button"
        class="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-background p-1 outline-none"
        :style="{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }"
        :aria-label="`${m.label}: ${plural(m.books.length, 'book')}${m.city ? '. Show its streets' : ''}`"
        v-on="on(m)"
      >
        <span
          class="block size-3 rounded-full bg-current outline-current outline-offset-2 group-hover:outline-2 group-focus-visible:outline-2"
          :class="active === m.label && 'outline-2'"
        />
        <span class="absolute top-full left-1/2 -translate-x-1/2 bg-background px-1 text-meta leading-tight whitespace-nowrap">
          {{ m.label }}
        </span>
      </button>
      <PlaceCardPopover :card="card" />
    </div>
    <p v-if="streets" class="text-meta">Streets {{ streets.attribution }}.</p>
  </div>
</template>
