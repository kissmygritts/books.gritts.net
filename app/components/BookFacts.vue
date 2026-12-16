<script setup lang="ts">
// Small labelled facts on the field, a book's details: in columns, or with
// `column` (from lg) one narrow column, each label beside its value.
// A null value reads "Not recorded", so a gap shows.
export interface Detail {
	label: string
	value: string | null
}

defineProps<{ facts: Detail[]; column?: boolean }>()
</script>

<template>
  <dl
    class="grid grid-cols-2 gap-x-8 gap-y-4 text-sm sm:grid-cols-3"
    :class="column ? 'lg:grid-cols-1' : 'lg:grid-cols-4'"
  >
    <div v-for="f in facts" :key="f.label" class="min-w-0" :class="column && 'lg:flex lg:items-baseline lg:gap-x-4'">
      <dt class="text-field-foreground/75 text-meta" :class="column && 'lg:w-32 lg:shrink-0'">{{ f.label }}</dt>
      <dd class="min-w-0 tabular-nums" :class="column ? 'mt-1 lg:mt-0' : 'mt-1'">{{ f.value ?? 'Not recorded' }}</dd>
    </div>
  </dl>
</template>
