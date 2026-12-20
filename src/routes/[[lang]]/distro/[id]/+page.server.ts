import { error } from '@sveltejs/kit';
import { distros } from '$lib/distros';
import { getTranslation, loadTranslation } from '$lib/i18n/translations';
import { getSiteTitle, localePath } from '$lib/i18n/locale';
import { SITE_URL } from '$lib/seo';
import { screenshotsForDistro } from '$lib/screenshots';
import { logoPath } from '$lib/utils/assets';

export const prerender = true;

export const entries = () =>
	distros.flatMap((distro) => [{ id: distro.id }, { id: distro.id, lang: 'be' }]);

export async function load({ params }) {
	const locale = params.lang === 'be' ? 'be' : 'en';
	// Server `load`s run concurrently with the layout's, so the locale's
	// translations must be awaited here rather than relied on from the layout.
	await loadTranslation(locale);
	const distro = distros.find((d) => d.id === params.id);
	if (!distro) {
		error(404, 'Distribution not found');
	}

	const screenshots = screenshotsForDistro(distro.id);

	const siteTitle = getSiteTitle(locale);
	const description = getTranslation(locale, `distros.${distro.id}.description`) || '';
	const homePath = localePath('/', locale);
	const distroPath = localePath(`/distro/${distro.id}`, locale);
	const jsonLd = [
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: siteTitle, item: `${SITE_URL}${homePath}` },
				{ '@type': 'ListItem', position: 2, name: distro.name, item: `${SITE_URL}${distroPath}` },
			],
		},
		{
			'@type': 'SoftwareApplication',
			name: distro.name,
			url: `${SITE_URL}${distroPath}`,
			applicationCategory: 'OperatingSystem',
			operatingSystem: 'Linux',
			description,
			inLanguage: locale,
			image: `${SITE_URL}${logoPath(distro.logo)}`,
			...(distro.website ? { sameAs: distro.website } : {}),
		},
	];

	return {
		distro,
		screenshots,
		seo: {
			title: `${distro.name} | ${siteTitle}`,
			description: description.length > 155 ? `${description.slice(0, 152).trim()}...` : description,
			image: `${logoPath(distro.logo)}`,
			jsonLd,
		},
	};
}
