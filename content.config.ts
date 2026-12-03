import { defineCollection, defineContentConfig, z } from '@nuxt/content'
import { bookSchema } from './shared/book-schema'

const list = z.array(z.string()).nullish()

export default defineContentConfig({
	collections: {
		// Hand-kept bibliographies for authors tracked to completion on /authors.
		// One <author-slug>.yml each; not from the vault.
		authors: defineCollection({
			type: 'data',
			source: 'authors/*.yml',
			schema: z.object({
				name: z.string(),
				books: z.array(
					z.object({
						title: z.string(),
						year: z.number().int(),
						/** The vault book's slug, when the titles don't match. */
						slug: z.string().nullish(),
						/** Hardcover book id, from scripts/bibliography.ts. */
						hardcover: z.number().int().nullish(),
					}),
				),
			}),
		}),
		// Hand-kept volume lists for series tracked to completion on /series.
		// One <series-slug>.yml each; not from the vault.
		series: defineCollection({
			type: 'data',
			source: 'series/*.yml',
			schema: z.object({
				/** The series exactly as the vault's `series` spells it. */
				name: z.string(),
				/** The authors of every volume, unless a volume says otherwise. */
				author: list,
				volumes: z.array(
					z.object({
						position: z.number(),
						title: z.string(),
						year: z.number().int(),
						author: list,
						/** The vault book's slug, when the titles don't match. */
						slug: z.string().nullish(),
						/** Hardcover book id, from scripts/series.ts. */
						hardcover: z.number().int().nullish(),
					}),
				),
			}),
		}),
		// Independent bookstores and what I bought at each, on /stores.
		// One <store-slug>.yml each; hand-kept, not from the vault.
		stores: defineCollection({
			type: 'data',
			source: 'stores/*.yml',
			schema: z.object({
				name: z.string(),
				url: z.string().nullish(),
				city: z.string().nullish(),
				address: z.string().nullish(),
				/** WGS84 degrees, for a map of stores. */
				lat: z.number().nullish(),
				lng: z.number().nullish(),
				trips: z.array(
					z.object({
						date: z.string(), // ISO yyyy-mm-dd
						books: z.array(
							z.object({
								title: z.string(),
								author: list,
								/** The vault book's slug, when the titles don't match. */
								slug: z.string().nullish(),
							}),
						),
					}),
				),
			}),
		}),
		// The yearly goal: `<year>: <lens id>`, one file, hand-kept, not from
		// the vault. The years land in `meta`; app/lib/goals.ts checks them
		// against LENSES. A year not listed had no goal.
		goals: defineCollection({
			type: 'data',
			source: 'goals.yml',
			schema: z.object({}),
		}),
		// One flat <slug>.md per book; the schema is in shared/book-schema.ts.
		books: defineCollection({
			type: 'data',
			source: 'books/*.md',
			schema: bookSchema,
		}),
	},
})
