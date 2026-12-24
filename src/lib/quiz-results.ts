/**
 * Locale-independent quiz outcome map.
 *
 * Which distros an answer recommends is *data*, not copy: it must be identical
 * for every language, so it lives here instead of being duplicated in
 * `locales/en.json` and `locales/be.json` (where the two copies could — and
 * did — drift apart).
 *
 * Keys are the dot-joined indices of the answer along the tree, e.g. `"1.0"`
 * = root answer 1 → its question's answer 0. Index 0 of the root is `"0"`.
 * Every leaf answer (one with a `result`) must have a key here; run
 * `npm run check:quiz` to verify that the locale trees still match this map.
 */
export const QUIZ_RESULTS = {
	/** Just a regular user → easiest, Windows-refugee-friendly experience */
	'0.0': ['zorin'],
	/** Just a regular user → standard user-friendly distro */
	'0.1': ['mint', 'kubuntu', 'popos'],
	/** Just a regular user → faster updates, small challenge */
	'0.2': ['fedora', 'openSUSE'],
	/** Preconfigured for gaming → don't care about editing system files */
	'1.0': ['bazzite', 'steamos'],
	/** Preconfigured for gaming → yes, want to edit system files */
	'1.1': ['nobara', 'pikaos', 'cachyos'],
	/** I want to develop on it */
	'2': ['fedora', 'openSUSE', 'kubuntu', 'popos'],
	/** Tech enthusiast, full control */
	'3': ['endeavouros', 'cachyos', 'openSUSE'],
	/** Recover an old PC → sluggish, but not extremely old */
	'4.0': ['mint'],
	/** Recover an old PC → produced more than 15 years ago */
	'4.1': ['lubuntu'],
	/** Recover an old PC → truly ancient */
	'4.2': ['antiX'],
	/** Apple Silicon — Asahi has no page in distros.json yet */
	'5': ['omarchy'],
	/** Android console — Armada has no page in distros.json yet */
	'6': []
} as const satisfies Record<string, readonly string[]>;

/** Dot-joined index path of an answer, matching a {@link QUIZ_RESULTS} key. */
export function quizResultKey(path: readonly number[]): string {
	return path.join('.');
}

/**
 * Result ids for an answer path, or `undefined` when the map has no entry —
 * which `check:quiz` treats as a failure, but the component tolerates at
 * runtime rather than rendering a broken result page.
 */
export function quizResultsFor(path: readonly number[]): readonly string[] | undefined {
	return (QUIZ_RESULTS as Readonly<Record<string, readonly string[] | undefined>>)[
		quizResultKey(path)
	];
}
