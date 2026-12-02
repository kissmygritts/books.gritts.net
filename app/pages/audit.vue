<script setup lang="ts">
// Audit (hidden, not in the nav): read books with a gap in their
// frontmatter, one section per gap.
import { auditGaps, DIVERSITY_TAGS, missingTags } from '@/lib/audit'
import { authorList, longDate, plural } from '@/lib/format'

useHead({ title: 'Audit', meta: [{ name: 'robots', content: 'noindex' }] })

const { all } = await useLedger()
const read = computed(() => all.value.filter((b) => b.status === 'read'))
const gaps = computed(() => auditGaps(all.value))
const summary = computed(() => {
	const n = new Set(gaps.value.flatMap((g) => g.books.map((b) => b.slug))).size
	return `${plural(n, 'read book')} of ${read.value.length} with a gap in the vault.`
})
const tagNote = `Diversity tags: ${DIVERSITY_TAGS.map(([, l]) => l).join(', ')}.`
</script>

<template>
  <div class="mx-auto max-w-ledger px-4 pt-30 pb-24 sm:px-8 lg:px-14">
    <h1 class="font-extralight text-title tracking-display">Audit</h1>
    <p class="mt-3.5 text-sm tabular-nums">{{ summary }}</p>
    <section v-for="g in gaps" :key="g.key" class="mt-12" :aria-labelledby="`audit-${g.key}`">
      <h2 :id="`audit-${g.key}`" class="font-normal text-heading">
        {{ g.title }} <span class="text-muted-foreground tabular-nums">{{ g.books.length }}</span>
      </h2>
      <p v-if="g.key === 'tags'" class="mt-1 text-sm">{{ tagNote }}</p>
      <ul v-if="g.books.length" class="mt-5 border-border border-t">
        <li
          v-for="b in g.books"
          :key="b.slug"
          class="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1.5 border-rule border-b py-2.75"
        >
          <div class="min-w-0">
            <p class="font-normal text-heading">{{ b.title }}</p>
            <p class="text-meta">{{ authorList(b.author) }}</p>
          </div>
          <div v-if="g.key === 'tags'" class="flex flex-wrap gap-1.5">
            <Badge v-for="t in missingTags(b)" :key="t">{{ t }}</Badge>
          </div>
          <span v-else-if="g.key === 'rating'" class="text-sm tabular-nums">
            {{ b.finished_at ? `Finished ${longDate(b.finished_at)}` : 'No finish date' }}
          </span>
          <span v-else class="text-sm tabular-nums">
            {{ b.started_at ? `Started ${longDate(b.started_at)}` : 'No start date' }}
          </span>
        </li>
      </ul>
      <EmptyState v-else title="None" />
    </section>
  </div>
</template>
