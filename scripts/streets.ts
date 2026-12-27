// Fetch every street around a city's stores from OpenStreetMap, for the
// city view of <StoreMap>.
//
//   npm run streets -- "San Diego, CA"   write public/geo/streets/<slug>.quantized.json
//
// The city is spelled as the stores' `city:` in content/stores/*.yml. The
// box is those stores' extent, with any nearby city's that shares its dot
// (app/lib/metro.ts; either name works), padded by PAD_KM, widened to the map's 8:5;
// rerun after adding a store that falls outside it. One Overpass request a
// run. Streets are drivable roads, motorway to living street: no service
// roads, paths or tracks. Three weights: freeways (motorway, trunk), main
// roads (primary, secondary) and the rest, ramps included. The file is
// projected and quantized for the map (scripts/quantize.ts).
// Data © OpenStreetMap contributors, ODbL.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { groupMetros } from '../app/lib/metro.ts'
import { slugify } from './hardcover.ts'
import { HEIGHT, quantizedJson, WIDTH } from './quantize.ts'

const PAD_KM = 1.5
/** The city view's width over height, as <StoreMap>'s viewBox. */
const ASPECT = WIDTH / HEIGHT
const FREEWAY = /^(motorway|trunk)$/
const MAJOR = /^(primary|secondary)$/
const ROADS =
	'^(motorway|trunk|primary|secondary|tertiary)(_link)?$|^(unclassified|residential|living_street)$'

const asked = process.argv[2]
if (!asked) {
	console.error('Usage: npm run streets -- "<city as the stores spell it>"')
	process.exit(1)
}

// The stores' top-level scalars, without a YAML parser: one per line.
const field = (yml: string, k: string) =>
	yml.match(new RegExp(`^${k}:\\s*(.+?)\\s*$`, 'm'))?.[1]
const dir = 'content/stores'
const stores = readdirSync(dir)
	.filter((f) => f.endsWith('.yml'))
	.map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
	.map((y) => ({
		city: field(y, 'city') ?? '',
		lng: Number(field(y, 'lng')),
		lat: Number(field(y, 'lat')),
	}))
	.filter((s) => s.city && Number.isFinite(s.lng) && Number.isFinite(s.lat))
const metro = groupMetros(stores).find((m) =>
	m.stores.some((s) => s.city === asked),
)
if (!metro) {
	console.error(`No store with city: ${asked} and lat / lng.`)
	process.exit(1)
}
const city = metro.name
const points = metro.stores.map((s) => [s.lng, s.lat])

// Pad in km, then widen the short side to ASPECT (km either way, so the
// box is ASPECT on a Mercator map at this latitude).
const lat0 = points.reduce((s, p) => s + p[1], 0) / points.length
const kmLat = 110.574
const kmLng = 111.32 * Math.cos((lat0 * Math.PI) / 180)
let w = Math.min(...points.map((p) => p[0])) - PAD_KM / kmLng
let e = Math.max(...points.map((p) => p[0])) + PAD_KM / kmLng
let s = Math.min(...points.map((p) => p[1])) - PAD_KM / kmLat
let n = Math.max(...points.map((p) => p[1])) + PAD_KM / kmLat
const wide = (e - w) * kmLng
const tall = (n - s) * kmLat
if (wide / tall < ASPECT) {
	const grow = (tall * ASPECT - wide) / 2 / kmLng
	w -= grow
	e += grow
} else {
	const grow = (wide / ASPECT - tall) / 2 / kmLat
	s -= grow
	n += grow
}
const r5 = (v: number) => Math.round(v * 1e5) / 1e5

const query = `[out:json][timeout:90];way["highway"~"${ROADS}"](${s},${w},${n},${e});out geom;`
const res = await fetch('https://overpass-api.de/api/interpreter', {
	method: 'POST',
	headers: {
		'Content-Type': 'application/x-www-form-urlencoded',
		'User-Agent': 'books-site-streets/1.0',
	},
	body: new URLSearchParams({ data: query }),
})
if (!res.ok) {
	console.error(`Overpass: ${res.status} ${await res.text()}`)
	process.exit(1)
}
const { elements } = (await res.json()) as {
	elements: {
		tags: { highway: string }
		geometry: { lat: number; lon: number }[]
	}[]
}

const freeway: number[][][] = []
const major: number[][][] = []
const minor: number[][][] = []
for (const el of elements) {
	const line = el.geometry.map((p) => [p.lon, p.lat])
	const h = el.tags.highway
	;(FREEWAY.test(h) ? freeway : MAJOR.test(h) ? major : minor).push(line)
}

const out = 'public/geo/streets'
mkdirSync(out, { recursive: true })
const file = `${out}/${slugify(city)}.quantized.json`
const bbox = [w, s, e, n].map(r5) as [number, number, number, number]
writeFileSync(file, quantizedJson(city, bbox, { freeway, major, minor }))
console.log(
	`${file}: ${freeway.length} freeway, ${major.length} major, ${minor.length} minor streets, ${Math.round(readFileSync(file).length / 1024)} KB`,
)
