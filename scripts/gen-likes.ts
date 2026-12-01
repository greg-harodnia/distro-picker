/**
 * Writes the current distro like counts to `src/lib/distro-likes.json`.
 *
 * The picker is prerendered, so every card ships with whatever counts are
 * available at build time. Baking them into a generated module means the
 * prerendered HTML and the first client render already show the real numbers,
 * instead of rendering 0 and popping to the actual count once the client-side
 * refresh resolves. `/api/likes` still runs afterwards and reconciles likes
 * added since the deploy.
 *
 * A failed fetch leaves the previous snapshot in place: likes are cosmetic, and
 * a build must not fail because Supabase happened to be unreachable. Wired into
 * `prebuild`, next to the sitemap.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'src/lib/distro-likes.json');

const supabaseUrl = process.env.PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

/** Keep the existing snapshot and let the build continue. */
function bail(reason: string): never {
	console.warn(`likes: ${reason}; keeping the existing snapshot.`);
	process.exit(0);
}

if (!supabaseUrl || !supabaseKey) {
	bail('PUBLIC_SUPABASE_URL / SUPABASE_ANON_KEY are not set');
}

const response = await fetch(`${supabaseUrl}/rest/v1/distros?select=id,likes&order=id`, {
	headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
}).catch(() => null);

if (!response?.ok) {
	bail(`Supabase answered with ${response ? response.status : 'a network error'}`);
}

const rows = (await response.json()) as Array<{ id: string; likes: number }>;
if (rows.length === 0) {
	bail('Supabase returned no distro rows');
}
const snapshot: Record<string, number> = {};

// Sorted keys keep the file's diff stable between builds.
for (const row of rows.sort((a, b) => a.id.localeCompare(b.id))) {
	if (typeof row.likes === 'number') snapshot[row.id] = row.likes;
}

writeFileSync(target, `${JSON.stringify(snapshot, null, '\t')}\n`);
console.log(`likes: ${Object.keys(snapshot).length} counters → src/lib/distro-likes.json`);
