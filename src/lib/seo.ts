export const SITE_URL = "https://distro-picker.vercel.app";

/** One schema.org node in a page's JSON-LD `@graph`. */
export type JsonLdNode = Record<string, unknown>;

/** Route `seo` payload read by the root layout. */
export interface SeoData {
	title?: string;
	description?: string;
	/** Page-specific schema.org nodes; the layout merges them with the site nodes. */
	jsonLd?: JsonLdNode[];
}

/** JSON for an inline `<script type="application/ld+json">` (escapes `<` so data can't close the tag). */
export function serializeJsonLd(data: unknown): string {
	return JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
}
