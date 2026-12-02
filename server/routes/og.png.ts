// /og.png: the link preview image every page shares (usePageMeta). The home
// grid at 1200×630: the default field (forest, light theme) with white dots,
// every finished book one dot, newest first, solid / ring / pip by the
// default lens (white men). Drawn as SVG and rasterised with resvg;
// prerendered, so every `npm run generate` redraws it from the current data.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { authorTag } from '~/lib/book'
import { byFinishDesc } from '~/lib/derive'
import { finishedBooks, ledgerBooks } from '~/lib/ledger'

const W = 1200
const H = 630
const PAD = 72
/** The home grid from `sm` up: a 1.25rem dot, a 1.375rem gap, a 1.5px outline. */
const GAP = 1.375 / 1.25
const STROKE = 1.5 / 20

/** OKLCH (L 0–1, C, h in degrees) to sRGB hex, via OKLab (Björn Ottosson). */
function oklchToHex(L: number, C: number, h: number): string {
	const a = C * Math.cos((h * Math.PI) / 180)
	const b = C * Math.sin((h * Math.PI) / 180)
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
	const linear = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]
	return `#${linear
		.map((x) => {
			const v = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
			const byte = Math.round(Math.min(1, Math.max(0, v)) * 255)
			return byte.toString(16).padStart(2, '0')
		})
		.join('')}`
}

/** The default field: the first `--field-light` in main.css, the `:root` one. */
function fieldColor(): string {
	const css = readFileSync(
		join(process.cwd(), 'app/assets/css/main.css'),
		'utf8',
	)
	const m = css.match(
		/--field-light:\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/,
	)
	if (!m) throw new Error('og.png: no --field-light in main.css')
	return oklchToHex(
		+(m[1] as string) / 100,
		+(m[2] as string),
		+(m[3] as string),
	)
}

/** The columns that give the biggest dot inside the padded box. */
function layout(n: number) {
	const w = W - 2 * PAD
	const h = H - 2 * PAD
	let best = { cols: 1, rows: n, d: 0 }
	for (let cols = 1; cols <= n; cols++) {
		const rows = Math.ceil(n / cols)
		const d = Math.min(
			w / (cols + GAP * (cols - 1)),
			h / (rows + GAP * (rows - 1)),
		)
		if (d > best.d) best = { cols, rows, d }
	}
	return best
}

export default defineEventHandler(async (event) => {
	const books = finishedBooks(ledgerBooks(await allBooks(event))).sort(
		byFinishDesc,
	)
	const { cols, rows, d } = layout(books.length)
	const pitch = d * (1 + GAP)
	const x0 = (W - (cols * pitch - d * GAP)) / 2 + d / 2
	const y0 = (H - (rows * pitch - d * GAP)) / 2 + d / 2
	const sw = d * STROKE

	const dots = books.map((b, i) => {
		const cx = (x0 + (i % cols) * pitch).toFixed(2)
		const cy = (y0 + Math.floor(i / cols) * pitch).toFixed(2)
		switch (authorTag(b.white_male_author)) {
			case 'other':
				return `<circle cx="${cx}" cy="${cy}" r="${(d / 2).toFixed(2)}"/>`
			case 'wm':
				return `<circle cx="${cx}" cy="${cy}" r="${((d - sw) / 2).toFixed(2)}" fill="none" stroke="#fff" stroke-width="${sw.toFixed(2)}"/>`
			default:
				return `<circle cx="${cx}" cy="${cy}" r="${(d / 10).toFixed(2)}"/>`
		}
	})

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${fieldColor()}"/>
<g fill="#fff">${dots.join('')}</g>
</svg>`
	const png = new Resvg(svg).render().asPng()

	setHeader(event, 'Content-Type', 'image/png')
	return png
})
