<script setup lang="ts">
// A cover in a circle, dithered to two inks (see <DitherFilters>). Initials
// when there is no image or it fails to load.
import { AvatarFallback, AvatarImage, AvatarRoot } from 'reka-ui'

const props = defineProps<{
	src?: string | null
	title: string
	/** Set when the title is printed next to the cover. */
	decorative?: boolean
	/** `md` for a book row, `lg` for the book card, `xl` for the book's page. */
	size?: 'md' | 'lg' | 'xl'
	/** `field`: dithered in white and the field color, for the book card. */
	ink?: 'page' | 'field'
}>()

const initials = computed(() =>
	props.title
		.replace(/^(the|a|an)\s+/i, '')
		.split(/\s+/)
		.filter((w) => /^[\p{L}\p{N}]/u.test(w))
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase())
		.join(''),
)
</script>

<template>
  <AvatarRoot
    :class="[
      'relative inline-flex shrink-0 overflow-hidden rounded-full border',
      { md: 'size-13', lg: 'size-20', xl: 'size-32 sm:size-40' }[size ?? 'md'],
      ink === 'field' ? 'border-current bg-field-card text-field-foreground' : 'border-current bg-muted',
    ]"
  >
    <AvatarImage
      v-if="src"
      :src="src"
      :alt="decorative ? '' : `Cover of ${title}`"
      loading="lazy"
      referrerpolicy="no-referrer"
      :class="['size-full object-cover', ink === 'field' ? 'filter-dither-field' : 'filter-dither']"
    />
    <AvatarFallback
      :class="['flex size-full items-center justify-center', size === 'xl' ? 'text-lede' : size === 'lg' ? 'text-heading' : 'text-meta']"
      :aria-label="decorative ? undefined : `No cover for ${title}`"
    >
      {{ initials }}
    </AvatarFallback>
  </AvatarRoot>
</template>
