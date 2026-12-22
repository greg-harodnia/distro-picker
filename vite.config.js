import { execFileSync } from 'node:child_process';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

/** Re-syncs distro descriptions in static/llms-full.txt with en.json. */
function llmsPlugin() {
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let timer;

	const generate = () => {
		try {
			execFileSync('bun', ['scripts/gen-llms.ts'], { stdio: 'inherit' });
		} catch (error) {
			console.error('llms: failed to sync static/llms-full.txt', error);
		}
	};

	return {
		name: 'gen-llms',
		/** @param {{ watcher: { on: (event: string, cb: (file: string) => void) => void } }} server */
		configureServer(server) {
			generate();
			/** @param {string} file */
			const schedule = (file) => {
				if (!file.replace(/\\/g, '/').endsWith('src/lib/locales/en.json')) return;
				clearTimeout(timer);
				timer = setTimeout(generate, 100);
			};
			server.watcher.on('change', schedule);
		}
	};
}

export default defineConfig({
	plugins: [llmsPlugin(), sveltekit()],
	// Bind an explicit loopback address so two Vite dev servers (e.g. this one
	// and slounia) really collide: the second then gets EADDRINUSE and Vite
	// bumps 5173 → 5174 automatically. With the default `localhost` host, Bun
	// quietly binds the other IP family instead, letting both apps share one
	// port number while `localhost` reaches whichever grabbed ::1 first.
	server: {
		host: '127.0.0.1'
	}
});
