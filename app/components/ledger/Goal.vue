<script setup lang="ts">
// The yearly goal (content/goals.yml): each year names a lens, and the goal
// is met when solid dots outnumber rings. A year shows three rows of dots,
// grouped and labelled by its own lens (no picker); the caption gives solid
// minus ring. Under "All", one row per year that had a goal, newest first,
// each filled by that year's lens. A year without a goal says so, no dots.
import type { DotRow } from '@/components/DotRows.vue'
import type { AuthorTag } from '@/lib/book'
import { plural } from '@/lib/format'
import { goalDiff, goalGroups } from '@/lib/goals'
import { finishYear, type LedgerBook, type LedgerYear } from '@/lib/ledger'
import { midSentence } from '@/lib/lens'

const props = defineProps<{ books: LedgerBook[]; years: number[] }>()
const year = defineModel<LedgerYear>('year', { required: true })
const goals = await useGoals()

const ORDER: AuthorTag[] = ['other', 'wm', 'untagged']
// Under "All" each row reads its own lens, so the key speaks of the goal.
const ALL_KEY: Record<AuthorTag, string> = {
	other: 'Toward the goal',
	wm: 'Against it',
	untagged: 'Neither',
}

const goal = computed(() =>
	year.value === 'all' ? undefined : goals.value.get(year.value),
)
const groups = computed(() => goal.value && goalGroups(props.books, goal.value))

const rows = computed<DotRow[]>(() => {
	if (year.value === 'all') {
		return [...goals.value]
			.sort(([a], [b]) => b - a)
			.map(([y, lens]) => {
				const books = props.books.filter((b) => finishYear(b) === y)
				return {
					key: String(y),
					label: String(y),
					sub: lens.name,
					books,
					lens,
					end: goalDiff(goalGroups(books, lens)),
				}
			})
			.filter((r) => r.books.length)
	}
	const lens = goal.value
	const g = groups.value
	if (!lens || !g) return []
	return ORDER.map((k) => ({
		key: k,
		label: lens.label[k],
		sub: plural(g[k].length, 'book'),
		books: g[k],
		lens,
	}))
})

const firstGoal = computed(() => Math.min(...goals.value.keys()))
const caption = computed(() => {
	if (year.value === 'all') {
		const left = props.years.filter((y) => !goals.value.has(y)).length
		const lead =
			'Each year with a goal, filled by its own lens, solid minus ring at the end of the row.'
		return left
			? `${lead} ${plural(left, 'year')} without a goal, not shown.`
			: lead
	}
	const lens = goal.value
	const g = groups.value
	if (!lens || !g) {
		return goals.value.size && year.value < firstGoal.value
			? `My goals start in ${firstGoal.value}.`
			: `I didn't set a goal for ${year.value}.`
	}
	const l = lens.label
	const lead =
		lens.id === 'wm'
			? 'Every year I set a goal. Not a book count: I try to read more books by everyone else than by white men.'
			: `Every year I set a goal. Not a book count: in ${year.value}, more books ${midSentence(l.other)} than ${midSentence(l.wm)}.`
	return `${lead} ${goalDiff(g)}. ${l.untagged} counts toward neither.`
})
const legendLabels = computed(() =>
	year.value === 'all' ? ALL_KEY : goal.value?.label,
)
</script>

<template>
  <DashPage
    id="goal"
    v-model:year="year"
    :legend="!!legendLabels"
    :legend-labels="legendLabels"
    title="Annual goal"
    :caption="caption"
    :years="years"
  >
    <DotRows v-if="rows.length" :rows="rows" />
    <p v-else-if="year === 'all'" class="font-extralight text-verdict">No goals set.</p>
    <p v-else class="font-extralight text-verdict">No goal in {{ year }}.</p>
  </DashPage>
</template>
