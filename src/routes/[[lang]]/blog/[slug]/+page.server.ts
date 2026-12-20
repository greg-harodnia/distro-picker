import { error } from '@sveltejs/kit';
import { getPost, getPostSlugs, toDetail, BLOG_INDEX_DESCRIPTION } from '$lib/blog/content';
import { renderMarkdown } from '$lib/blog/markdown';
import { loadTranslation, getTranslation } from '$lib/i18n/translations';
import { getSiteTitle, localePath } from '$lib/i18n/locale';
import { SITE_URL } from '$lib/seo';

export const prerender = true;

export const entries = () =>
	getPostSlugs().flatMap((slug) => [{ slug }, { slug, lang: 'be' }]);

export async function load({ params }) {
	const locale = params.lang === 'be' ? 'be' : 'en';
	// Server `load`s run concurrently with the layout's, so the locale's
	// translations must be awaited here rather than relied on from the layout.
	await loadTranslation(locale);

	const resolved = getPost(params.slug, locale);
	if (!resolved) {
		error(404, 'Post not found');
	}

	const { file, usingFallback } = resolved;
	// The page header already renders the post title as the page's single
	// <h1>; drop the identical leading H1 from the markdown body so posts
	// don't end up with two identical H1s.
	const body = file.body.replace(
		/^\s*#\s+(.+?)\s*\n/,
		(heading, text) =>
			text.trim().toLowerCase() === file.meta.title.trim().toLowerCase() ? '' : heading
	);
	const { html: contentHtml, headings } = renderMarkdown(
		body,
		getTranslation(locale, 'pages.blog.copy')
	);

	const siteTitle = getSiteTitle(locale);
	const description = file.meta.description || BLOG_INDEX_DESCRIPTION;
	// Fallback posts are English content served under `/be`; point the schema
	// at the English original so it matches the layout's canonical link.
	const postPath = usingFallback
		? `/blog/${params.slug}`
		: localePath(`/blog/${params.slug}`, locale);
	const jsonLd = [
		{
			'@type': 'BlogPosting',
			mainEntityOfPage: `${SITE_URL}${postPath}`,
			headline: file.meta.title,
			description: file.meta.description,
			datePublished: file.meta.date,
			// Falls back to the publish date for posts that were never edited.
			dateModified: file.meta.updated ?? file.meta.date,
			inLanguage: file.lang,
			url: `${SITE_URL}${postPath}`,
			author: { '@type': 'Organization', name: siteTitle },
			publisher: {
				'@type': 'Organization',
				name: siteTitle,
				logo: { '@type': 'ImageObject', url: `${SITE_URL}/linux.webp` }
			},
			image: `${SITE_URL}/og-image.png`
		}
	];

	return {
		post: toDetail(params.slug, locale, contentHtml, usingFallback),
		// The post's `##` sections, used by the floating table of contents.
		headings,
		seo: {
			title: `${file.meta.title} | ${siteTitle}`,
			description: description.length > 155 ? `${description.slice(0, 152).trim()}...` : description,
			jsonLd,
		},
	};
}