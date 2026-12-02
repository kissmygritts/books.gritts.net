// Link previews: the title, description and image messaging apps, Mastodon
// and Bluesky read when a link is shared. Every public page calls it; the
// image is the shared /og.png (server/routes/og.png.ts). URLs are absolute
// on the production host.
export const SITE_URL = 'https://books.gritts.net'

export function usePageMeta(meta: {
	title: MaybeRefOrGetter<string>
	/** A short line in the site's voice. */
	description: MaybeRefOrGetter<string>
	path: string
}) {
	const url = SITE_URL + meta.path
	useSeoMeta({
		ogTitle: meta.title,
		description: meta.description,
		ogDescription: meta.description,
		ogUrl: url,
		ogType: 'website',
		ogSiteName: 'books.gritts.net',
		ogImage: `${SITE_URL}/og.png`,
		ogImageWidth: 1200,
		ogImageHeight: 630,
		ogImageType: 'image/png',
		ogImageAlt:
			"A grid of white dots on a green field, one for every book I've read.",
		twitterCard: 'summary_large_image',
	})
}
