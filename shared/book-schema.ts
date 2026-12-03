// The `books` collection schema, one definition shared by content.config.ts
// and scripts/lint-books.ts (which runs under plain Node, where importing
// @nuxt/content fails). Nuxt Content's `z` is this same zod.
import { z } from 'zod'

// One flat content/books/<slug>.md per book, hand-edited (scripts/books.ts
// has the file format). Only title, slug and status are guaranteed; to-read
// books leave most fields empty, so everything else is nullable and optional.
const day = z.string().nullish() // ISO yyyy-mm-dd
const list = z.array(z.string()).nullish()

export const bookSchema = z.object({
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
	/** Formats the owner owns: physical / ebook / audiobook; empty = none. Not how it was read (`audible`). */
	copies: z.array(z.enum(['physical', 'ebook', 'audiobook'])).nullish(),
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
})
