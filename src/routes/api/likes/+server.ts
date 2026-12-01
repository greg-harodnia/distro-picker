import { json } from '@sveltejs/kit';
import { supabase } from '$lib/server/supabase';
import type { RequestHandler } from './$types';

// The counters are a global aggregate: identical for every visitor, no cookies,
// no auth. They're also cosmetic, so a minute of staleness is invisible while it
// collapses one Supabase query per visit into roughly one per minute overall.
const CACHE_CONTROL = 'public, s-maxage=60, stale-while-revalidate=600';

export const GET: RequestHandler = async () => {
	const { data, error } = await supabase.from('distros').select('id, likes');

	if (error) {
		console.error('Failed to fetch likes:', error);
		return json({ likes: [] }, { status: 500 });
	}

	return json({ likes: data ?? [] }, { headers: { 'Cache-Control': CACHE_CONTROL } });
};

export const POST: RequestHandler = async ({ request }) => {
	const { distroId, delta } = await request.json();

	if (!distroId || (delta !== 1 && delta !== -1)) {
		return json({ error: 'Invalid input' }, { status: 400 });
	}

	const { data, error } = await supabase.rpc('increment_distro_likes', {
		p_id: distroId,
		p_delta: delta,
	});

	if (error) {
		console.error('Failed to update likes:', error);
		return json({ error: 'Failed to update likes' }, { status: 500 });
	}

	return json({ likes: typeof data === 'number' ? data : null });
};
