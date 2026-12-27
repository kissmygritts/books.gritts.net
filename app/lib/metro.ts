// Nearby cities share one dot on the US map and one street map, shared by
// <StoreMap> and scripts/streets.ts so both group alike. No imports, so the
// script can load it.

/** Cities this close to a bigger one join it: their dots would overlap. */
export const NEAR_KM = 40

export interface CityPoint {
	city: string
	lng: number
	lat: number
}

export interface Metro<T> {
	/** The city with the most stores, which names the dot and the file. */
	name: string
	/** The middle of that city's own stores. */
	lng: number
	lat: number
	stores: T[]
}

function km(a: { lng: number; lat: number }, b: { lng: number; lat: number }) {
	const mid = (((a.lat + b.lat) / 2) * Math.PI) / 180
	return Math.hypot(
		(a.lng - b.lng) * 111.32 * Math.cos(mid),
		(a.lat - b.lat) * 110.574,
	)
}

/** Group stores by city, then each city into the nearest bigger one within NEAR_KM. */
export function groupMetros<T extends CityPoint>(
	stores: readonly T[],
): Metro<T>[] {
	const by = new Map<string, T[]>()
	for (const s of stores) by.set(s.city, [...(by.get(s.city) ?? []), s])
	const cities = [...by]
		.map(([name, list]) => ({
			name,
			lng: list.reduce((n, s) => n + s.lng, 0) / list.length,
			lat: list.reduce((n, s) => n + s.lat, 0) / list.length,
			stores: list,
		}))
		.sort(
			(a, b) =>
				b.stores.length - a.stores.length || a.name.localeCompare(b.name),
		)
	const metros: Metro<T>[] = []
	for (const c of cities) {
		const near = metros
			.filter((m) => km(m, c) <= NEAR_KM)
			.sort((a, b) => km(a, c) - km(b, c))[0]
		if (near) near.stores.push(...c.stores)
		else metros.push(c)
	}
	return metros
}
