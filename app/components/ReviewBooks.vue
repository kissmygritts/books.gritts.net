<script setup lang="ts" generic="T extends Book">
// A short list of books on the year in review, one row each: the book's
// dot (opens the book card), title and author, then a figure in the `end`
// slot (a rating, pages, days).
import type { Book } from '@/lib/book'
import { authorList } from '@/lib/format'
import type { Lens } from '@/lib/lens'

defineProps<{ books: T[]; lens: Lens }>()
defineSlots<{ end(props: { book: T }): unknown }>()
const card = useBookCard()
</script>

<template>
  <ul class="border-border border-t">
    <li
      v-for="b in books"
      :key="b.slug"
      class="flex items-center gap-x-4 border-rule border-b py-2.75"
    >
      <button
        type="button"
        class="shrink-0 rounded-full p-1 hover:outline-2 hover:outline-current focus-visible:outline-2 focus-visible:outline-current"
        :aria-label="`${b.title}, show the book card`"
        v-on="card.on(b)"
      >
        <BookDot :tag="lens.tag(b)" />
      </button>
      <div class="min-w-0 flex-1">
        <p class="font-normal text-heading">{{ b.title }}</p>
        <p class="text-meta">{{ authorList(b.author) }}</p>
      </div>
      <span class="shrink-0 text-right text-sm tabular-nums"><slot name="end" :book="b" /></span>
    </li>
    <BookCardPopover :card="card" />
  </ul>
</template>
