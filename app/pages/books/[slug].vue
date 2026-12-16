<script setup lang="ts">
// One book, on the field like home: the books related to it over every
// finished book's dot (<BookKin>), a few details (a missing one reads
// "Not recorded") beside the review when there is one (the markdown
// under the frontmatter), then the books finished before and after it.
// Gaps follow the page's spacing scale (books-ui, Spacing).
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import type { Detail } from '@/components/BookFacts.vue'
import { RATING_MAX, STATUS_LABEL } from '@/lib/book'
import { genres } from '@/lib/derive'
import { authorList, longDate, plural } from '@/lib/format'
import { genreName } from '@/lib/kin'
import type { LedgerBook } from '@/lib/ledger'
import { daysOf } from '@/lib/shape'

const slug = String(useRoute().params.slug)
const data = await useBook(slug)
if (!data.value) {
	throw createError({
		statusCode: 404,
		statusMessage: 'No such book',
		fatal: true,
	})
}
const page = data.value
const { book, review, before, after } = page

// As wide as the home grid.
const cols = Math.ceil(Math.sqrt(page.dots.length * 3))
// Long titles with their subtitles would fill the screen at title size.
const long = book.title.length > 40
const byline = `${authorList(book.author)}${book.publication_year ? `, ${book.publication_year}` : ''}`

function readingLine(): string {
	const { status, started_at: from, finished_at: to } = book
	if (status === 'to-read') return 'Up next, not started'
	if (!to) {
		const since = from ? ` since ${longDate(from)}` : ''
		return status === 'reading'
			? `Reading${since}`
			: `${STATUS_LABEL[status]}${from ? `, started ${longDate(from)}` : ''}`
	}
	const verb = status === 'abandoned' ? 'Abandoned' : 'Finished'
	const days = daysOf(book as LedgerBook)
	if (days == null) return `${verb} ${longDate(to)}`
	if (days === 0) return `${verb} ${longDate(to)}, the day I started it`
	return `${longDate(from as string)} to ${longDate(to)}, ${plural(days, 'day')}`
}

const list = (v: readonly string[] | null | undefined) =>
	v?.length ? v.join(', ') : null
const genre = list(genres(book).map(genreName))

// Only these, by the owner's choice; the other fields stay in the file.
const details: Detail[] = [
	...(book.status === 'to-read'
		? []
		: [
				{
					label: 'Rating',
					value: book.rating ? `${book.rating}/${RATING_MAX}` : 'Unrated',
				},
			]),
	{
		label: 'Published',
		value: book.publication_year ? String(book.publication_year) : null,
	},
	{ label: 'Length', value: book.pages ? plural(book.pages, 'page') : null },
	{
		label: 'Genre',
		value: genre && genre.charAt(0).toUpperCase() + genre.slice(1),
	},
	{
		label: 'Set in',
		value: book.places?.length ? book.places.join('; ') : null,
	},
	{
		label: 'Debut',
		value: book.debut == null ? null : book.debut ? 'Yes' : 'No',
	},
	{ label: 'Written in', value: book.original_language },
	{ label: 'Author’s country', value: list(book.author_country) },
]

useHead({
	title: book.title,
	bodyAttrs: { class: 'bg-field text-field-foreground' },
})
usePageMeta({
	title: book.title,
	description: `${[
		`By ${authorList(book.author)}`,
		book.finished_at
			? `finished ${longDate(book.finished_at)}`
			: STATUS_LABEL[book.status].toLowerCase(),
		...(book.rating ? [`rated ${book.rating}/${RATING_MAX}`] : []),
		...(book.pages ? [plural(book.pages, 'page')] : []),
	].join(', ')}.`,
	path: `/books/${slug}`,
})
</script>

<template>
  <article class="px-4 py-16 sm:px-16">
    <div class="mx-auto w-dot-grid" :style="{ '--cols': cols }">
      <header class="flex flex-col gap-x-8 gap-y-4 sm:flex-row sm:items-center">
        <BookCover :src="book.cover_image" :title="book.title" decorative size="xl" ink="field" />
        <div class="min-w-0">
          <h1 :class="['font-extralight tracking-display', long ? 'text-verdict' : 'text-title']">{{ book.title }}</h1>
          <p class="mt-2">{{ byline }}</p>
          <p class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums">
            <RatingBadge v-if="book.rating" :rating="book.rating" bare />
            <span>{{ readingLine() }}</span>
          </p>
        </div>
      </header>

      <BookKin :page="page" class="mt-16" />

      <!-- With a review: details left, review right; stacked, the review
           comes first. Without one the details take the full width. -->
      <div
        class="mt-16 border-current border-t pt-8"
        :class="review && 'grid gap-x-8 gap-y-16 lg:grid-cols-3'"
      >
        <section v-if="review" class="lg:col-span-2" aria-labelledby="book-review">
          <h2 id="book-review" class="font-normal text-heading">Review</h2>
          <ContentRenderer :value="review" class="review mt-4" />
        </section>

        <section :class="review && 'lg:order-first'" aria-labelledby="book-details">
          <h2 id="book-details" class="font-normal text-heading">Details</h2>
          <BookFacts :facts="details" :column="!!review" class="mt-4" />
        </section>
      </div>

      <nav
        v-if="before || after"
        aria-label="Books finished before and after"
        class="mt-16 flex justify-between gap-8 border-current border-t pt-8"
      >
        <NuxtLink v-if="before" :to="`/books/${before.slug}`" rel="prev" class="group min-w-0">
          <span class="flex items-center gap-1.5 text-field-foreground/75 text-meta"><ArrowLeft class="size-3.5" aria-hidden="true" />Read before</span>
          <span class="mt-1 block font-normal text-heading underline-offset-4 group-hover:underline">{{ before.title }}</span>
        </NuxtLink>
        <NuxtLink v-if="after" :to="`/books/${after.slug}`" rel="next" class="group ml-auto min-w-0 text-right">
          <span class="flex items-center justify-end gap-1.5 text-field-foreground/75 text-meta">Read after<ArrowRight class="size-3.5" aria-hidden="true" /></span>
          <span class="mt-1 block font-normal text-heading underline-offset-4 group-hover:underline">{{ after.title }}</span>
        </NuxtLink>
      </nav>
    </div>
  </article>
</template>
