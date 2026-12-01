<script setup lang="ts">
// One book as one dot, the site's only mark. Solid: everyone else. Ring: a
// white man. A small pip: untagged. A faint dotted ring: unread, on /authors. Ink is currentColor, so a dot takes the
// surface it sits on.
import { cva } from 'class-variance-authority'
import { type AuthorTag, authorTag } from '@/lib/book'

const props = withDefaults(
	defineProps<{
		/** A book's `white_male_author`; or pass `tag` directly. */
		value?: boolean | null
		tag?: AuthorTag
		/** `md` is the site's `--dot`; `grid` takes it from the home grid's `dot-grid`. */
		size?: 'grid' | 'md' | 'sm'
		/** A book in a tracked bibliography not read yet: a faint dotted ring, no tag. */
		unread?: boolean
	}>(),
	{ size: 'md' },
)

const dot = cva('relative block shrink-0 rounded-full border-dot', {
	variants: {
		tag: {
			other: 'border-current bg-current',
			wm: 'border-current',
			untagged: 'border-transparent',
					},
		size: { grid: '', md: 'size-(--dot)', sm: 'size-2.5' },
	},
})
const t = computed(() =>
	props.unread ? 'unread' : (props.tag ?? authorTag(props.value)),
)
</script>

<template>
  <!-- Unread: round dots spaced evenly all the way round (a CSS dotted
       border leaves a gap on a circle). pathLength splits the circle into
       equal steps, one zero-length round-capped dash each. -->
  <svg
    v-if="t === 'unread'"
    :class="{ md: 'size-(--dot)', sm: 'size-2.5', grid: '' }[size]"
    class="block shrink-0 overflow-visible opacity-40"
    viewBox="0 0 20 20"
    aria-hidden="true"
  >
    <circle
      cx="10"
      cy="10"
      r="9.25"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      vector-effect="non-scaling-stroke"
      :pathLength="size === 'sm' ? 10 : 18"
      stroke-dasharray="0 1"
    />
  </svg>
  <span v-else :class="dot({ tag: t, size })" aria-hidden="true">
    <span
      v-if="t === 'untagged'"
      class="absolute inset-0 m-auto size-1 rounded-full bg-current"
    />
  </span>
</template>
