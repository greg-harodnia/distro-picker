import { listPosts, BLOG_INDEX_DESCRIPTION } from '$lib/blog/content';
import { getTranslation, loadTranslation } from '$lib/i18n/translations';
import { getSiteTitle } from '$lib/i18n/locale';
import { supabase } from '$lib/server/supabase';
import type { BlogStats } from '$lib/supabase-types';
import type { BlogPostSummary } from '$lib/blog/types';
import type { Language } from '$lib/locales/types';

// Blog pages are intentionally dynamic: the post list/content is fetched
// when a visitor goes to the blog, not baked into the initial SSR HTML.
export const prerender = false;

async function fetchAllBlogStats(): Promise<BlogStats[]> {
	const { data, error } = await supabase.from('blog_posts').select('slug, views, likes');

	if (error) {
		console.error('Failed to fetch blog stats:', error);
		return [];
	}
	return (data as BlogStats[]) ?? [];
}

export async function load({ params, setHeaders }): Promise<{
	posts: BlogPostSummary[];
	// This is intentionally streamed instead of awaited. Supabase is an
	// external dependency and must not delay the post list or client navigation.
	stats: Promise<BlogStats[]>;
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

	// View/like counters for the cards. Degrades to [] (counters show 0)
	// when the `blog_posts` table isn't set up yet. SvelteKit streams this
	// promise after the page data, so a slow stats query cannot block /blog.
	const stats = fetchAllBlogStats().catch(() => []);

	// The page is identical for every visitor of a given locale; only the
	// counters can drift. Caching the HTML for a minute keeps Supabase reads
	// (and the function invocation) off the per-visit path, and the counters are
	// cosmetic enough that a minute of staleness never shows.
	setHeaders({
		'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
	});

	return {
		posts: listPosts(locale),
		stats,
		locale,
		seo: {
			title: `${blogTitle} | ${siteTitle}`,
			description: blogDescription,
		},
	};
}