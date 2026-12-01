import { json } from '@sveltejs/kit';
import { invalidateByTag } from '@vercel/functions';
import { supabase } from '$lib/server/supabase';
import type { RequestHandler } from './$types';

// The counters are a global aggregate: identical for every visitor, no cookies,
// no auth. The prerendered page already ships the build-time counts, so this
// response is only the reconciliation — and likes change on the scale of days,
// so hours of staleness are invisible. A liker never waits on it either: the
// click is applied optimistically and the POST answers with the new count.
const CACHE_CONTROL = 'public, s-maxage=21600, stale-while-revalidate=3600';

/**
 * Tag on the cached GET, so a like can purge it instead of waiting out
 * `s-maxage`. Kept short and reused by both handlers — a typo would silently
 * turn every like back into a TTL-bound update.
 */
const CACHE_TAG = 'distro-likes';

export const GET: RequestHandler = async () => {
	const { data, error } = await supabase.from('distros').select('id, likes');

	if (error) {
		console.error('Failed to fetch likes:', error);
		return json({ likes: [] }, { status: 500 });
	}

	return json(
		{ likes: data ?? [] },
		{ headers: { 'Cache-Control': CACHE_CONTROL, 'Vercel-Cache-Tag': CACHE_TAG } }
	);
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

	// Make the new count visible to every visitor on their next request instead
	// of within `s-maxage`. Best-effort: if the purge fails, the TTL still
	// corrects the cache, and the liker already saw the change.
	await invalidateByTag(CACHE_TAG).catch((purgeError) => {
		console.error('Failed to purge likes cache:', purgeError);
	});

	return json({ likes: typeof data === 'number' ? data : null });
};
