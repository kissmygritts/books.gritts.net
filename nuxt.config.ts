import { readdirSync, readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import { PALETTE_BOOT } from './app/lib/palette'

// The year in review (/[year]) is linked from nowhere, so the crawler won't
// find it: prerender one page per year with a finished book, read from the
// books' frontmatter at build time.
function reviewRoutes(): string[] {
	const dir = new URL('./content/books/', import.meta.url)
	const years = new Set<string>()
	for (const f of readdirSync(dir)) {
		if (!f.endsWith('.md')) continue
		const m = readFileSync(new URL(f, dir), 'utf8').match(
			/^finished_at: "(\d{4})-/m,
		)
		if (m?.[1]) years.add(m[1])
	}
	return [...years].sort().map((y) => `/${y}`)
}

// One page per book (/books/<slug>). The crawler only sees the tab and year
// /books opens on, so list them all. The slug is the filename.
function bookRoutes(): string[] {
	return readdirSync(new URL('./content/books/', import.meta.url))
		.filter((f) => f.endsWith('.md'))
		.map((f) => `/books/${f.slice(0, -3)}`)
}

export default defineNuxtConfig({
	modules: ['@nuxt/content', 'shadcn-nuxt'],
	devtools: { enabled: true },
	devServer: { port: 8008 }, // 8008 reads like "BOOK"
	compatibilityDate: '2025-07-15',

	components: [
		// shadcn primitives live in components/ui; scan only .vue so the
		// re-export index.ts files don't double-register.
		{ path: '~/components/ui', extensions: ['vue'], pathPrefix: false },
		'~/components',
	],

	css: ['~/assets/css/main.css'],

	// The build date stands in for the ledger's GENERATED: "as of" and the
	// current year/month are fixed at generate time, so SSR and hydration agree.
	runtimeConfig: {
		public: { generatedAt: new Date().toISOString().slice(0, 10) },
	},

	app: {
		head: {
			htmlAttrs: { lang: 'en' },
			title: 'Books',
			meta: [{ name: 'color-scheme', content: 'light dark' }],
			script: [{ innerHTML: PALETTE_BOOT, tagPosition: 'head' }],
			link: [
				{
					rel: 'alternate',
					type: 'application/atom+xml',
					title: 'Books finished',
					href: '/feed.xml',
				},
				{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
				{
					rel: 'preconnect',
					href: 'https://fonts.gstatic.com',
					crossorigin: '',
				},
				{
					rel: 'stylesheet',
					href: 'https://fonts.googleapis.com/css2?family=Outfit:wght@200;300;400;500&display=swap',
				},
			],
		},
	},

	// The dashboard is now the rest of home; old links land on its first chart.
	routeRules: { '/dashboard': { redirect: '/#numbers' } },

	nitro: {
		preset: 'static',
		prerender: {
			crawlLinks: true,
			routes: [
				'/',
				'/dashboard',
				'/books',
				'/authors',
				'/series',
				'/bookstores',
				'/styleguide',
				'/llms.txt',
				'/books.csv',
				'/feed.xml',
				'/shelf.json',
				'/og.png',
				...reviewRoutes(),
				...bookRoutes(),
			],
		},
	},

	vite: { plugins: [tailwindcss()] },

	shadcn: { prefix: '', componentDir: '@/components/ui' },
})
