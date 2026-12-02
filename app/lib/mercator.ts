// Web Mercator fitted to a box, shared by scripts/streets.ts (which writes
// the street files in these units) and <StoreMap> (which places the stores
// on them). No imports, so the script can load it.

/** [west, south, east, north] in degrees. */
export type BBox = [number, number, number, number]

const rad = (d: number) => (d * Math.PI) / 180
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))

/**
 * Project `bbox` onto a `width` × `height` box (y down), centered, scaled
 * to fit: what d3's geoMercator().fitExtent does for a box, without its
 * curved edges.
 */
export function fitMercator(bbox: BBox, width: number, height: number) {
	const [w, s, e, n] = bbox
	const k = Math.min(width / (rad(e) - rad(w)), height / (mercY(n) - mercY(s)))
	const ox = (width - (rad(e) - rad(w)) * k) / 2
	const oy = (height - (mercY(n) - mercY(s)) * k) / 2
	return (lng: number, lat: number): [number, number] => [
		(rad(lng) - rad(w)) * k + ox,
		(mercY(n) - mercY(lat)) * k + oy,
	]
}
