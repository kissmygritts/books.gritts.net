<script setup lang="ts">
// The book page's fact picker: the lens picker's select (<LensSelect>),
// set in a sentence, "4 other books [set in Texas]", so the trigger takes
// the sentence's size. Its list is this book's shared facts, in
// alphabetical order, each with how many other books share it. Only used
// on the field.
import { ChevronDown } from '@lucide/vue'
import {
	SelectContent,
	SelectItem,
	SelectItemText,
	SelectPortal,
	SelectRoot,
	SelectTrigger,
	SelectValue,
	SelectViewport,
} from 'reka-ui'
import { plural } from '@/lib/format'
import type { Fact } from '@/lib/kin'

const props = defineProps<{ facts: Fact[] }>()
const model = defineModel<string>({ required: true })
const phrase = computed(
	() => props.facts.find((f) => f.key === model.value)?.phrase ?? '',
)
const options = computed(() =>
	[...props.facts].sort((a, b) =>
		a.name.localeCompare(b.name, 'en', { numeric: true }),
	),
)

function pick(v: unknown) {
	if (typeof v === 'string' && v) model.value = v
}
</script>

<template>
  <SelectRoot :model-value="model" @update:model-value="pick">
    <SelectTrigger
      :aria-label="`Related books: ${phrase}`"
      class="flex min-w-0 cursor-pointer items-center gap-3 border-current border-b text-left outline-none focus-visible:border-b-2 focus-visible:-mb-px"
    >
      <SelectValue>{{ phrase }}</SelectValue>
      <ChevronDown class="size-3.5 shrink-0" aria-hidden="true" />
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        position="popper"
        side="bottom"
        align="start"
        :side-offset="8"
        :collision-padding="16"
        class="z-50 min-w-64 overflow-hidden rounded-3xl bg-field-card text-field-foreground motion-safe:animate-in motion-safe:fade-in-0"
      >
        <SelectViewport class="max-h-80 p-2">
          <SelectItem
            v-for="f in options"
            :key="f.key"
            :value="f.key"
            class="group flex cursor-pointer select-none items-center gap-2.5 rounded-full px-3 py-1.5 text-meta text-field-foreground/75 outline-none data-highlighted:bg-current/15 data-highlighted:text-field-foreground aria-selected:font-medium aria-selected:text-field-foreground"
          >
            <span
              class="size-1.75 shrink-0 rounded-full border border-current group-aria-selected:bg-current"
              aria-hidden="true"
            />
            <SelectItemText>{{ f.name }}</SelectItemText>
            <span class="ml-auto pl-4 tabular-nums" aria-hidden="true">{{ f.kin.length }}</span>
            <span class="sr-only">, {{ plural(f.kin.length, 'other book') }}</span>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
