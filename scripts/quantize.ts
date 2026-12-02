// The street file format <StoreMap> reads: every street projected with
// fitMercator onto the map's width × height, in 1/scale pixel steps.
// Each street is [x0, y0, dx1, dy1, ...]: the first point, then each point
// as the step from the one before, so <StoreMap> draws it as an SVG path
// with a relative lineto (`M x0 y0 l dx1 dy1 ...`) in a viewBox `scale`
// times the map's. Repeated points (a 0, 0 step) are dropped.
import { type BBox, fitMercator } from '../app/lib/mercator.ts'

export const WIDTH = 960
export const HEIGHT = 600
export const SCALE = 4

export type Lines = Record<'freeway' | 'major' | 'minor', number[][][]>

const ENCODING =
	'Each street is a flat list [x0, y0, dx1, dy1, dx2, dy2, ...]: the first point, then each point as the step from the one before. Units are 1/scale of a pixel on a width x height Web Mercator map of bbox (y down).'

function encode(line: number[][], proj: ReturnType<typeof fitMercator>) {
	const out: number[] = []
	let px = 0
	let py = 0
	for (const [lng, lat] of line) {
		const [x, y] = proj(lng, lat)
		const X = Math.round(x * SCALE)
		const Y = Math.round(y * SCALE)
		if (out.length && X === px && Y === py) continue
		out.push(X - px, Y - py)
		px = X
		py = Y
	}
	return out
}

/** The file's text: a header, then one street per line, so it diffs and reads. */
export function quantizedJson(city: string, bbox: BBox, lines: Lines) {
	const proj = fitMercator(bbox, WIDTH, HEIGHT)
	const head = {
		city,
		attribution: '© OpenStreetMap contributors, ODbL',
		bbox,
		encoding: ENCODING,
		width: WIDTH,
		height: HEIGHT,
		scale: SCALE,
	}
	const parts = Object.entries(head).map(
		([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`,
	)
	const keys = ['freeway', 'major', 'minor'] as const
	keys.forEach((k, i) => {
		const rows = lines[k]
			.map((l) => encode(l, proj))
			.filter((l) => l.length > 2)
			.map((l) => JSON.stringify(l))
		parts.push(
			`  "${k}": [\n    ${rows.join(',\n    ')}\n  ]${i < keys.length - 1 ? ',' : ''}`,
		)
	})
	return `{\n${parts.join('\n')}\n}\n`
}
