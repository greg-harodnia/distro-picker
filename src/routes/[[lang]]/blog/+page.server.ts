import { listPosts, BLOG_INDEX_DESCRIPTION } from '$lib/blog/content';
import { getTranslation, loadTranslation } from '$lib/i18n/translations';
import { getSiteTitle } from '$lib/i18n/locale';
import type { BlogPostSummary } from '$lib/blog/types';
import type { Language } from '$lib/locales/types';

export const prerender = true;

export async function load({ params }): Promise<{
	posts: BlogPostSummary[];
	locale: Language;
	seo: { title: string; description: string };
}> {
	const locale = params.lang === 'be' ? 'be' : 'en';
	// Server `load`s run concurrently with the layout's, so the locale's
	// translations must be awaited here rather than relied on from the layout.
	await loadTranslation(locale);

	const siteTitle = getSiteTitle(locale);
	const blogTitle = getTranslation(locale, 'pages.blog.title');
	const blogDescription = BLOG_INDEX_DESCRIPTION;

	return {
		posts: listPosts(locale),
		locale,
		seo: {
			title: `${blogTitle} | ${siteTitle}`,
			description: blogDescription,
		},
	};
}
