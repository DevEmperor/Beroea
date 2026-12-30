// Fails the build when the first visit gets too heavy, and names browser features that Safari 16.4 lacks.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = new URL('../dist/client/', import.meta.url).pathname;
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const size = (f) => gzipSync(readFileSync(join(dist, f))).length / 1024;

// Everything the first page load needs: the entry script, its preloaded chunks and the style sheet.
const initial = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const BUDGET_KB = 160;
const kb = initial.reduce((n, f) => n + size(f), 0);
console.log(`First visit, scripts and styles (gzip): ${kb.toFixed(1)} kB of ${BUDGET_KB} kB budget (${initial.length} files)`);

// Features newer than Safari 16.4.
const RISKY = [
  [/\.withResolvers\(/, 'Promise.withResolvers (Safari 17.4)'],
  [/Object\.groupBy|Map\.groupBy/, 'groupBy (Safari 17.4)'],
  [/\.(?:isSubsetOf|symmetricDifference|isDisjointFrom)\(/, 'Set methods (Safari 17)'],
  [/Promise\.try\(/, 'Promise.try (Safari 18.2)'],
  [/Intl\.DurationFormat/, 'Intl.DurationFormat (Safari 18.4)'],
];
const problems = [];
const assets = readdirSync(join(dist, 'assets'));
for (const f of assets.filter((f) => f.endsWith('.js'))) {
  const code = readFileSync(join(dist, 'assets', f), 'utf8');
  for (const [re, name] of RISKY) if (re.test(code)) problems.push(`${f}: ${name}`);
}
if (problems.length) console.warn('Possibly missing in older browsers:\n  ' + problems.join('\n  '));

const errors = [];
if (kb > BUDGET_KB) errors.push('The first visit exceeds its budget.');
const months = assets.filter((f) => /^month-\d\d-.*\.js$/.test(f)).length;
if (months !== 24) errors.push(`${months} quiz files instead of 24.`);
if (!existsSync(join(dist, 'sw.js')) || /__(?:PRECACHE|VERSION)__/.test(readFileSync(join(dist, 'sw.js'), 'utf8'))) errors.push('The service worker is missing or not filled in.');
if (assets.some((f) => f.endsWith('.map'))) errors.push('Source maps would be published.');
// The build once shortened the endless movement in the pictures to "none". In development everything was fine.
const css = assets.filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dist, 'assets', f), 'utf8')).join('');
if (!css.includes('animation-iteration-count:infinite')) errors.push('The pictures of the months would stand still.');
for (const e of errors) console.error(e);
process.exit(errors.length ? 1 : 0);
