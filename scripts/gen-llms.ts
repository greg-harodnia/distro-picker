/// <reference types="node" />
/**
 * Syncs the distro descriptions in `static/llms-full.txt` with `en.json`.
 *
 * `llms-full.txt` is otherwise hand-maintained (homepage prose, ordering, key
 * facts), so this only refreshes the description paragraph under each distro's
 * `URL:` line. Running on `prebuild` and from the Vite dev watcher keeps those
 * paragraphs current whenever their copy in `en.json` changes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../src/lib/seo.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'static/llms-full.txt');

interface Locale {
	distros: Record<string, { description?: string }>;
}

const en = JSON.parse(readFileSync(join(root, 'src/lib/locales/en.json'), 'utf8')) as Locale;
const source = readFileSync(target, 'utf8');
const eol = source.includes('\r\n') ? '\r\n' : '\n';
const lines = source.split(/\r?\n/);
const urlPrefix = `URL: ${SITE_URL}/distro/`;
const output: string[] = [];
const seen = new Set<string>();
const missing: string[] = [];
const malformed: string[] = [];
let updated = 0;

for (let i = 0; i < lines.length; i++) {
	const line = lines[i];
	output.push(line);
	if (!line.startsWith(urlPrefix)) continue;

	const id = line.slice(urlPrefix.length).trim();
	if (seen.has(id)) {
		malformed.push(id);
		continue;
	}
	seen.add(id);

	const description = en.distros[id]?.description;
	if (!description) {
		missing.push(id);
		continue;
	}

	// The description is the paragraph after the blank line following `URL:`.
	let end = i + 2;
	if (lines[i + 1] !== '' || end >= lines.length || lines[end] === '') {
		malformed.push(id);
		continue;
	}
	while (end < lines.length && lines[end] !== '') end++;

	output.push('', ...description.split(/\r?\n/));
	i = end - 1;
	updated += 1;
}

if (missing.length > 0) {
	throw new Error(`missing description in en.json for: ${missing.join(', ')}`);
}
if (malformed.length > 0) {
	throw new Error(`malformed llms-full.txt section for: ${malformed.join(', ')}`);
}
if (updated === 0) {
	throw new Error(`no distro sections matched ${urlPrefix}* in ${target}`);
}

const unchanged = Object.keys(en.distros).filter((id) => !seen.has(id));
if (unchanged.length > 0) {
	console.warn(`llms-full: no section in llms-full.txt for: ${unchanged.join(', ')}`);
}

const result = output.join(eol);
if (result !== source) {
	writeFileSync(target, result);
	console.log(`llms-full: synced ${updated} distro descriptions → static/llms-full.txt`);
} else {
	console.log(`llms-full: ${updated} distro descriptions already up to date`);
}
