import tailwindcss from '@tailwindcss/vite'
import { PALETTE_BOOT } from './app/lib/palette'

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
				'/stores',
				'/styleguide',
				'/llms.txt',
				'/books.csv',
				'/feed.xml',
				'/og.png',
			],
		},
	},

	vite: { plugins: [tailwindcss()] },

	shadcn: { prefix: '', componentDir: '@/components/ui' },
})
