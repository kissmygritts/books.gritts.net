import { defineCollection, defineContentConfig, z } from '@nuxt/content'

// One flat <slug>.md per book, written by the vault's sync-site.ts.
// Frontmatter only, property names and values as the vault writes them.
// Only title, slug and status are guaranteed; to-read books leave most
// fields empty, so everything else is nullable and optional.
const day = z.string().nullish() // ISO yyyy-mm-dd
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
		books: defineCollection({
			type: 'data',
			source: 'books/*.md',
			schema: z.object({
				title: z.string(),
				slug: z.string(),
				status: z.enum(['to-read', 'reading', 'read', 'abandoned']),
				author: list,
				cover_image: z.string().nullish(),
				genre: list,
				pages: z.number().int().nullish(),
				publication_year: z.number().int().nullish(),
				isbn: z.union([z.number(), z.string()]).nullish(),
				started_at: day,
				finished_at: day,
				/** 1–8, the owner's own scale. Never rescale. */
				rating: z.number().int().nullish(),
				/** URL, or "none" when there is no article. */
				wikipedia: z.string().nullish(),
				hardcover_id: z.string().nullish(),
				storygraph_id: z.string().nullish(),
				audible: z.boolean().nullish(),
				series: list,
				series_number: z.number().nullish(),
				/** Yearly goal tag. false counts toward the goal; null = untagged. */
				white_male_author: z.boolean().nullish(),
				/** One entry per author: man / woman / nonbinary. */
				author_gender: list,
				/** true if any author is a person of color. */
				author_poc: z.boolean().nullish(),
				/** Author nationality, one or more countries (plain text, e.g. "United States"). */
				author_country: list,
				/** Language the book was first written in. Translated = not "English". */
				original_language: z.string().nullish(),
				/** Region first (US state, else country), optional city. */
				places: list,
				/** true if any author is Indigenous, anywhere. */
				author_indigenous: z.boolean().nullish(),
				/** true if any author has publicly identified as LGBTQ+. */
				author_lgbtq: z.boolean().nullish(),
				/** Death years of the authors who have died; empty = all living. */
				author_died: z.array(z.number().int()).nullish(),
				/** true if this is the first book of any of its authors. */
				debut: z.boolean().nullish(),
				/** Major juried prizes the book won; empty = none. */
				awards: list,
				/** On an ALA Top 10 / Top 100 list or in PEN America's ban index. */
				challenged: z.boolean().nullish(),
			}),
		}),
	},
})
