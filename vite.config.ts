import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

/** The quiz of a month (assets/month-01-….js) is loaded when it is needed, not with the first visit. */
const ON_DEMAND = /^assets\/month-\d\d-/;

/** Emits the service worker with the list of all built files, so the app works offline after the first visit. */
function serviceWorker(): Plugin {
  return {
    name: 'beroea-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      if (this.environment?.name !== 'client') return;
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.startsWith('.') && f !== 'index.html' && !ON_DEMAND.test(f));
      const pub = readdirSync(new URL('./public', import.meta.url)).filter((f) => !f.startsWith('_') && !['og.png', 'robots.txt', 'manifest.webmanifest'].includes(f));
      const files = ['/', ...built.map((f) => '/' + f), ...pub.map((f) => '/' + f)];
      const source = readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8').replace('"__PRECACHE__"', JSON.stringify(files)).replace('__VERSION__', Date.now().toString(36));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

/**
 * App version (package.json), shown in the settings and returned by /api/health. BEROEA_VERSION overrides
 * it, to test the update notice with two local builds.
 */
const VERSION: string = process.env.BEROEA_VERSION || JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

export default defineConfig(({ mode }) => ({
  plugins: mode === 'test' ? [] : [svelte(), cloudflare({ viteEnvironment: { name: 'worker' } }), serviceWorker()],
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  environments: {
    client: {
      build: { target: ['safari16.4', 'es2022'] },
    },
  },
  resolve: mode === 'test' ? { alias: { 'cloudflare:workers': fileURLToPath(new URL('./test/workers-stub.ts', import.meta.url)) } } : {},
  test: { include: ['test/**/*.test.ts'] },
}));
