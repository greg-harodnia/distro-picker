import { distros } from '$lib/distros';
import { getTranslation, loadTranslation } from '$lib/i18n/translations';
import { getSiteTitle, localePath } from '$lib/i18n/locale';
import { SITE_URL } from '$lib/seo';
import { allScreenshots } from '$lib/screenshots';
import { logoPath } from '$lib/utils/assets';

export async function load({ params }) {
	const locale = params.lang === 'be' ? 'be' : 'en';
	// Server `load`s run concurrently with the layout's, so the locale's
	// translations must be awaited here rather than relied on from the layout.
	await loadTranslation(locale);
	const screenshots = allScreenshots();

	// The page describes the picker (`WebApplication`) and the catalogue it
	// lists (`ItemList`). The `WebSite`/`Organization` nodes live in the layout.
	const homeUrl = `${SITE_URL}${localePath('/', locale)}`;
	const jsonLd = [
		{
			'@type': 'WebApplication',
			name: getSiteTitle(locale),
			url: homeUrl,
			description: getTranslation(locale, 'app.seoDescription') || '',
			applicationCategory: 'UtilitiesApplication',
			operatingSystem: 'Any',
			browserRequirements: 'Requires JavaScript',
			isAccessibleForFree: true,
			inLanguage: locale,
			featureList: [
				'Find and pick the right Linux distro for your needs',
				'Filter Linux distributions by purpose, release model, desktop environment and base',
				'Guided quiz that recommends a distribution',
				'Distribution pages with screenshots, specifications and project links'
			]
		},
		{
			'@type': 'ItemList',
			numberOfItems: distros.length,
			itemListElement: distros.map((distro, index) => ({
				'@type': 'ListItem',
				position: index + 1,
				item: {
					'@type': 'SoftwareApplication',
					name: distro.name,
					url: `${SITE_URL}${localePath(`/distro/${distro.id}`, locale)}`,
					image: `${SITE_URL}${logoPath(distro.logo)}`,
					applicationCategory: 'OperatingSystem',
					operatingSystem: 'Linux'
				}
			}))
		}
	];

	// The homepage's title/description are the shared `app.*` brand strings
	// (see the layout's `<svelte:head>`); only the blog and distro routes
	// return their own `seo` title/description overrides.
	return { screenshots, seo: { jsonLd } };
}
