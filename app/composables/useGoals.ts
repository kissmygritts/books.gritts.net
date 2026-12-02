// The yearly goals from content/goals.yml, year → lens.
import { parseGoals } from '@/lib/goals'

export async function useGoals() {
	const { data } = await useAsyncData('goals', () =>
		queryCollection('goals').first(),
	)
	return computed(() =>
		parseGoals(data.value?.meta as Record<string, unknown> | undefined),
	)
}
