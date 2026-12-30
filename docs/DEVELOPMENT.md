# Development

## Parts

| Path | What |
| --- | --- |
| `data/` | The plan (`plan.txt`), chapter lengths, videos, and the quiz, one file per month |
| `src/shared/` | The plan as data and calendar, types shared by both sides |
| `src/client/` | The app: Svelte 5, no router or state library |
| `src/worker/` | The API under `/api/*`: accounts, groups, sync, live channel, push, watchwords |
| `src/sw.js` | Service worker: use without a connection, notifications |
| `migrations/` | The database (D1) |
| `legal/` | Imprint and privacy policy, shown in the app |
| `scripts/` | Data check, icons, keys, checks |

### How ticks travel

The page works on its own copy of everything. A tick counts at once, is kept in `localStorage` and sent in a batch. The server keeps the later of two changes to the same reading, so devices can be offline for days. It then tells the person's other devices and the members of their groups over a WebSocket. Every person has one Durable Object (`Channel`) that holds the connections of their devices and hibernates in between.

"Is reading" is an entry with an end time (twice the reading time, 15 to 60 minutes). Nothing has to stay open for it, so it is also shown while the reader's phone lies on the table.

### When the plan begins

`data/plan.txt` has 24 months without a year. Everyone has a month in which their plan begins, kept as one number (`monthNumber` in `src/shared/plan.ts`). `planAt(start, year, month, day)` says where a date stands. A second setting, `startMonth`, leaves out earlier months for people who join a plan that is under way.

### The icon in someone's colour

`scripts/build-icons.mjs` writes the icons as PNG files with a table of 256 colours and notes how much of the page edge is in each of them. For another colour the Worker replaces only that table (`src/worker/icons.ts`, addresses like `/icon/2060c9/192.png`). `/manifest.webmanifest` always has the same address, because Chrome may stop updating an installed app when it moves. The server fills in the icons in the colour of the person signed in.

### What others may see

The server decides, not the page (`src/worker/state.ts`). Members of the same group see name, colour, picture, read days and the last reading. With "share" off they see only name, colour and picture. A quiet reading is not told to anyone, neither live nor as a notification.

The app cuts a profile picture to 320 × 320 pixels before it is sent. The Worker takes only a small square JPEG, drops everything in the file that is not the picture (`src/worker/pictures.ts`) and keeps it in the database. Each picture has an id that cannot be guessed, and even with it only members of a common group get it. A new picture has a new id, so browsers may keep the old one without ever showing it by mistake.

## Working on it

```bash
npm run dev      # http://localhost:5190
npm run check    # types
npm test         # unit tests
npm run build    # checks the data, builds, checks the size
```

On the local server a date can be pretended, to look at any day of the plan. In the console of the browser:

```js
localStorage.setItem('beroea.now', '2027-02-09T06:40'); // and reload
```

Texts in the app are German. Code, addresses of pages, comments and documents are English.

## Checks in the browser

They drive a headless Chromium and need the development server with made-up people:

```bash
rm -rf .wrangler/state && npm run db:migrate:local
npm run dev                            # in a second terminal
node scripts/checks/seed.mjs           # five people, one group, as of 9 February 2027
```

| Script | What it checks |
| --- | --- |
| `api.mjs` | The server without a page: who may do what, limits, privacy, live messages |
| `flows.mjs` | Two friends use the app with real clicks, from the first visit to deleting the accounts |
| `tour.mjs [scene …]` | Pictures of every page in four sizes, light and dark. Finds content that is too wide, small tap targets, weak contrast and console errors |
| `offline.mjs` | The built app without a connection, and a push message on the screen |
| `update.mjs` | The notice about a new version, while the server is swapped |
| `shots.mjs` | Takes the pictures for the README and `public/og.png` |

Firefox and Safari's engine are worth a look before larger releases, because each of them draws a few things in its own way.

`offline.mjs` and `update.mjs` need the built app (`npm run build && npm run preview`, then `BASE=http://localhost:5191`). `CHECK_OUT` sets where pictures go.

## Running your own copy

1. `npx wrangler login`, then set your `account_id`, domain (`routes`, `APP_URL`) and sender (`EMAIL_FROM`) in `wrangler.jsonc`. Leave `EMAIL_FROM` empty to go without e-mails.
2. `npx wrangler d1 create beroea --jurisdiction=eu` and enter the `database_id`.
3. `node scripts/vapid-keys.mjs` makes a key pair for notifications. The public half goes into `wrangler.jsonc`, the private one into `npx wrangler secret put VAPID_PRIVATE_KEY`.
4. `npm run db:migrate:remote`, then `npm run deploy`.
5. Replace `legal/` with your own imprint and privacy policy.

If you change the app, the licence (AGPL) asks you to publish your version of the source.

## Releasing

1. Run the checks above. After a change to `scripts/icons/` run `node scripts/build-icons.mjs` first (needs librsvg and ImageMagick).
2. Raise `version` in `package.json`, describe the change in `CHANGELOG.md`, take new pictures with `shots.mjs` if the look has changed, and read the README again.
3. Commit, tag `v<version>`, push both, create a GitHub release.
4. `npx wrangler whoami`, `npm run db:migrate:remote` if there is a new migration, `npm run deploy`.
5. `https://beroea.app/api/health` has to name the new version. Open pages show "Eine neue Version ist da" within seconds.
