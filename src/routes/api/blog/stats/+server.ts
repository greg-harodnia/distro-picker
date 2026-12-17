import { json } from '@sveltejs/kit';
import { supabase } from '$lib/server/supabase';
import type { RequestHandler } from './$types';
import type { BlogStats } from '$lib/supabase-types';

// The counters are a global aggregate, so the response is safe to cache at the
// edge. Blog cards are informational; six hours of staleness keeps view/like
// updates from turning every index visit into a Supabase read.
const CACHE_CONTROL = 'public, s-maxage=21600, stale-while-revalidate=3600';

export const GET: RequestHandler = async () => {
	const { data, error } = await supabase.from('blog_posts').select('slug, views, likes');

	if (error) {
		console.error('Failed to fetch blog stats:', error);
		return json({ stats: [] }, { status: 500 });
	}

	return json(
		{ stats: (data as BlogStats[]) ?? [] },
		{ headers: { 'Cache-Control': CACHE_CONTROL } }
	);
};
