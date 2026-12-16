<script setup lang="ts">
// A book in brief: dithered cover, title, author, finish date, rating. The
// body of <BookCardPopover>. A pill, so its ends are concentric with the
// round cover; sized to its content. A book being read shows its start
// date instead, and no rating. No border: the surface contrast is the
// edge. On the field palette: the field's other shade (`field-card`), white
// text and cover ink. Hierarchy by color and weight, not size:
// title in ink, everything else muted. Data only: the rating as circles,
// the finish date bare. The title links to the book's page.
import { type Book, bookPath } from '@/lib/book'
import { authorList, longDate } from '@/lib/format'

const props = defineProps<{ book: Book }>()
// One line, so every pill is the same height: the title before any subtitle
// ("Essentialism: The Disciplined Pursuit of Less" → "Essentialism"), then
// truncated. The full title is on hover and in the popover's aria-label.
const short = computed(() => props.book.title.split(/:\s/)[0])
const path = computed(() => bookPath(props.book))
const when = computed(() => {
	const b = props.book
	if (b.finished_at) return longDate(b.finished_at)
	if (b.status === 'read') return 'No finish date'
	if (b.status === 'reading')
		return b.started_at
			? `Reading since ${longDate(b.started_at)}`
			: 'Reading now'
	return b.publication_year
		? `Not read yet, ${b.publication_year}`
		: 'Not read yet'
})
</script>

<template>
  <div class="flex w-max max-w-88 items-center gap-4 rounded-full bg-field-card p-3 pr-8 text-field-foreground">
    <BookCover :src="book.cover_image" :title="book.title" decorative size="lg" ink="field" />
    <div class="grid min-w-0">
      <p class="truncate font-normal text-heading" :title="book.title">
        <NuxtLink v-if="path" :to="path" class="underline-offset-4 hover:underline" prefetch-on="interaction">{{ short }}</NuxtLink>
        <template v-else>{{ short }}</template>
      </p>
      <p class="truncate text-meta text-field-foreground/75">{{ authorList(book.author) }}</p>
      <p class="mt-2.5 flex items-center gap-3 text-meta text-field-foreground/75 tabular-nums">
        <RatingBadge v-if="book.status !== 'reading'" :rating="book.rating" bare />
        <span>{{ when }}</span>
      </p>
    </div>
  </div>
</template>
