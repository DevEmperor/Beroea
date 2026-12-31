# Development

## Parts

| Path | What |
| --- | --- |
| `data/` | The plan (`plan.txt`), chapter lengths, videos, and the quiz in 24 files |
| `src/shared/` | The plan as data and calendar, types shared by both sides |
| `src/client/` | The app: Svelte 5, no router or state library |
| `src/client/scenes/` | The pictures of the 24 months and the mountain of the group, as drawing instructions |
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

### Changing the order of the plan

The questions of the quiz belong to a reading, not to a day. The build looks up in `data/quiz/` where they stand (`quizPlaces` in `vite.config.ts`), so readings can move in `data/plan.txt` without touching them. The number `day` in those files is only where a reading stood when its questions were written. Ticks belong to a day, though: once people have read a month, its order has to stay. The picture of a month shows something that is read in it, which a test checks.

### The icon in someone's colour

`scripts/build-icons.mjs` writes the icons as PNG files with a table of 256 colours and notes how much of the page edge is in each of them. For another colour the Worker replaces only that table (`src/worker/icons.ts`, addresses like `/icon/2060c9/192.png`). `/manifest.webmanifest` always has the same address, because Chrome may stop updating an installed app when it moves. The server fills in the icons in the colour of the person signed in.

### The pictures

There are no image files. Each month has a function in `src/client/scenes/` that draws an SVG of 900 × 300 units with the tools in `kit.ts`. Everything random in it comes from a fixed seed, so a picture always looks the same. The drawings know only eight tones (`f0` to `f6` and `fg` for areas, `l0` … for lines). `src/shared/tones.ts` works them out from someone's colour.

What moves is a layer of its own that is only shifted, turned or faded (`Layers.svelte`), so nothing is painted again while it moves. The layers rest when the picture is off the screen, when nobody has touched the page for 75 seconds, and when animations are switched off. The small pictures in the plan are the same drawings as still images.

`climb.ts` says where the 15 stations lie for a given size and finds room for the faces and names, `mountain.ts` draws the mountain round that path. `shelf.ts` puts the books on boards of a given width.

### How large everything is

`src/client/lib/size.ts` draws the pages at nine tenths of the size they are designed in, times what is chosen in the settings. Phones and tablets get it as the scale in the viewport tag, so the layout follows by itself. Browsers on computers ignore that tag, there the body gets a CSS `zoom`. Two rules follow from that:

- What is measured in pixels of the window (`getBoundingClientRect`, `clientX`, `innerWidth`) is divided by `zoom()` before it is used as a CSS length or compared with `offsetWidth`.
- `100vw` and `100dvh` are divided by `var(--zoom)` where the full window is meant.

### Signing in with a code

`src/worker/codes.ts` keeps a request for a code under a random ticket, and only the hashes of both. The ticket stays in the browser that asked, the six digits go to the address. A code is worth nothing without its ticket, holds for 15 minutes and five tries. So nobody can guess it, and nobody can lock someone else out by asking for codes. An account without a password has an empty `pw_hash`. Whatever needs the password otherwise (changing the address, deleting the account) takes a code from it.

An account that somebody made with a foreign address and never confirmed is taken over by the first person who proves the address: the password, the sessions and the groups of the first one are gone then.

### What others may see

The server decides, not the page (`src/worker/state.ts`). Members of the same group see name, colour, picture, read days and the last reading. With "share" off they see only name, colour and picture. A quiet reading is not told to anyone, neither live nor as a notification.

The app cuts a profile picture to 320 × 320 pixels before it is sent. The Worker takes only a small square JPEG, drops everything in the file that is not the picture (`src/worker/pictures.ts`) and keeps it in the database. Each picture has an id that cannot be guessed, and even with it only members of a common group get it. A new picture has a new id, so browsers may keep the old one without ever showing it by mistake.

### Whoever runs the app

`/admin` shows all accounts and groups and can change them (`src/worker/admin.ts`). It opens for the addresses in the secret `ADMIN_EMAILS`, once they are confirmed. Everyone else gets the same answer as for an address that does not exist, and the page itself is only loaded by those who may open it (`src/client/lib/lazy.svelte.ts`). The questions to the database in it cannot change anything, and hide passwords and keys. A quiet reading stays quiet there too.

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
node scripts/checks/seed.mjs           # five people in a group and one in her second year, as of 9 February 2027
```

| Script | What it checks |
| --- | --- |
| `api.mjs` | The server without a page: who may do what, limits, privacy, live messages |
| `admin.mjs` | The area for whoever runs the app: that everything in it works, and that nobody else notices it |
| `flows.mjs` | Two friends use the app with real clicks, from the first visit to deleting the accounts |
| `steps.mjs` | The first steps on "Heute": each is answered on the spot, and every answer counts |
| `tour.mjs [scene …]` | Pictures of every page in four sizes, light and dark. Finds content that is too wide, small tap targets, weak contrast and console errors. `DRAWN=150` does the same in the largest size of the settings |
| `robust.mjs [part …]` | What people do without meaning any harm: nonsense in every field, wild and double taps, odd addresses, damaged storage, foreign answers, a connection that comes and goes. Its parts may run at the same time |
| `offline.mjs` | The built app without a connection, and a push message on the screen |
| `update.mjs` | The notice about a new version, while the server is swapped |
| `shots.mjs` | Takes the pictures for the README and `public/og.png` |

Firefox and Safari's engine are worth a look before larger releases, because each of them draws a few things in its own way.

Both local servers use the same database, so run the checks that write (`api`, `admin`, `flows`, `offline`) one after the other.

`offline.mjs` and `update.mjs` need the built app (`npm run build && npm run preview`, then `BASE=http://localhost:5191`). `CHECK_OUT` sets where pictures go.

## Running your own copy

1. `npx wrangler login`, then set your `account_id`, domain (`routes`, `APP_URL`) and sender (`EMAIL_FROM`) in `wrangler.jsonc`. Leave `EMAIL_FROM` empty to go without e-mails.
2. `npx wrangler d1 create beroea --jurisdiction=eu` and enter the `database_id`.
3. `node scripts/vapid-keys.mjs` makes a key pair for notifications. The public half goes into `wrangler.jsonc`, the private one into `npx wrangler secret put VAPID_PRIVATE_KEY`. Your own address goes into `npx wrangler secret put ADMIN_EMAILS`, if you want to use `/admin`.
4. `npm run db:migrate:remote`, then `npm run deploy`.
5. Replace `legal/` with your own imprint and privacy policy.

If you change the app, the licence (AGPL) asks you to publish your version of the source.

## Releasing

1. Run the checks above. After a change to `scripts/icons/` run `node scripts/build-icons.mjs` first (needs librsvg and ImageMagick).
2. Raise `version` in `package.json`, describe the change in `CHANGELOG.md`, take new pictures with `shots.mjs` if the look has changed, and read the README again.
3. Commit, tag `v<version>`, push both, create a GitHub release.
4. `npx wrangler whoami`, `npm run db:migrate:remote` if there is a new migration, `npm run deploy`.
5. `https://beroea.app/api/health` has to name the new version. Open pages show "Eine neue Version ist da" within seconds.
