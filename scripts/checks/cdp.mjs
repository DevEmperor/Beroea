// Shared parts of the check scripts: a headless Chromium driven over the DevTools protocol, and sign-in
// with the local test accounts that `node scripts/checks/seed.mjs` creates. Development tools only.
//
// Environment:
//   BASE       the site to check (default http://localhost:5190, the development server)
//   CHECK_OUT  where pictures and browser profiles go (default: <tmp>/beroea-checks)
//   CHROMIUM   the browser to start (default: chromium)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const BASE = (process.env.BASE ?? 'http://localhost:5190').replace(/\/$/, '');
/** The local server: only there do the test accounts exist. */
export const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE);
export const OUT = process.env.CHECK_OUT ?? join(tmpdir(), 'beroea-checks');
mkdirSync(OUT, { recursive: true });

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Made-up people. They exist only in the local database. */
export const PEOPLE = [
  { name: 'Jonas', email: 'jonas@example.com', color: '#b3372b' },
  { name: 'Miriam', email: 'miriam@example.com', color: '#2060c9' },
  { name: 'Tobias', email: 'tobias@example.com', color: '#2a7a3b' },
  { name: 'Lea', email: 'lea@example.com', color: '#9a5b00' },
  { name: 'Maximilian-Alexander', email: 'max@example.com', color: '#7a3fb0' },
  { name: 'Hanna', email: 'hanna@example.com', color: '#00757d' },
];
export const PASSWORD = 'local-test-only-1';
/** Whoever runs the app, as ADMIN_EMAILS in .dev.vars names them (see .dev.vars.example). */
export const ADMIN = { name: 'Admin', email: 'admin@example.com' };

/** A small API client with a cookie jar of its own. `ip` keeps the people apart for the request limits. */
export function client() {
  let cookie = '';
  const call = async (method, path, body, headers = {}) => {
    const r = await fetch(`${BASE}/api/${path}`, {
      method,
      headers: { 'X-Beroea': '1', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: `beroea_session=${cookie}` } : {}), ...headers },
      body: body === undefined || body instanceof Uint8Array ? body : JSON.stringify(body),
    });
    const set = /beroea_session=([^;]*)/.exec(r.headers.get('set-cookie') ?? '');
    if (set) cookie = set[1];
    const text = await r.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: r.status, json, text, headers: r.headers };
  };
  return { call, get cookie() { return cookie; }, set cookie(v) { cookie = v; } };
}

/** Signs in with a local test account and returns its client. */
export async function signIn(index = 0) {
  if (!LOCAL) throw new Error(`The test accounts exist only on the local server, not on ${BASE}.`);
  const c = client();
  const r = await c.call('POST', 'auth/login', { email: PEOPLE[index].email, password: PASSWORD }, { 'CF-Connecting-IP': `10.2.${Date.now() % 250}.${index}` });
  if (!c.cookie) throw new Error(`Sign-in as ${PEOPLE[index].email} failed (${r.status} ${r.text}). Is the server running, and was seed.mjs run?`);
  return c;
}

/** Starts a headless Chromium with a fresh profile and returns helpers for its page. */
export async function browser(name, { cookie, now } = {}) {
  const dir = join(OUT, `profile-${name}-${process.pid}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  // The browser picks a free port and writes it into its profile. A number picked here could belong to the
  // browser of another check, which would then click around in the wrong account.
  const proc = spawn(
    process.env.CHROMIUM ?? 'chromium',
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--lang=de-DE', '--no-first-run', '--hide-scrollbars', 'about:blank'],
    { stdio: 'ignore' },
  );
  process.on('exit', () => {
    proc.kill();
    // The browser may still be writing for a moment.
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 });
    } catch {}
  });
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(150);
    try {
      const port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {}
  }
  if (!target) throw new Error('Chromium did not start. Set CHROMIUM to its path.');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  /** Everything the page complained about. */
  const errors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method && listeners.has(m.method)) listeners.get(m.method)(m.params);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const i = ++id;
      pending.set(i, (m) => (m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result)));
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  /** Runs an expression in the page (promises are awaited) and returns its value. */
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Log.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (cookie) await send('Network.setCookie', { name: 'beroea_session', value: cookie, url: BASE, httpOnly: true });
  const pretend = (when) => send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('beroea.now', '${when}') } catch {}` });
  if (now) await pretend(now);

  /** Clicks for real, in the middle of the first element that matches (or whose text is `text`). */
  const point = (selector, text) =>
    evaluate(`(() => {
      const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length && (${JSON.stringify(text ?? null)} === null || e.textContent.trim().includes(${JSON.stringify(text ?? '')})));
      if (!el) return null;
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    })()`);
  const click = async (selector, text, { hold = 0, wait = 450 } = {}) => {
    // A sheet may still be on its way in when the computer is busy, so the place has to be the same twice.
    let p = await point(selector, text);
    for (let i = 0, last; i < 30 && p && String(p) !== last; i++) {
      last = String(p);
      await sleep(60);
      p = await point(selector, text);
    }
    if (!p) throw new Error(`Nothing to click: ${selector} ${text ?? ''}`);
    const [x, y] = p;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    if (hold) await sleep(hold);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(wait);
  };

  let screen = { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false };
  return {
    send,
    /** Calls `fn` with every event of this kind. */
    on: (method, fn) => void listeners.set(method, fn),
    evaluate,
    errors,
    point,
    click,
    type: async (selector, text) => {
      // With several browsers at work a page may take a moment longer.
      for (let i = 0; i < 20 && !(await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)); i++) await sleep(100);
      await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.focus(); el.select?.(); })()`);
      await send('Input.insertText', { text });
      await sleep(80);
    },
    key: async (key, code = key, vk = 0) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
      await sleep(250);
    },
    pretend,
    /** Everything that can be read on the page. Spaces that keep words together count as spaces. */
    text: () => evaluate(`document.body.innerText.replaceAll('\\u00a0', ' ')`),
    /** Hands the page an upright photo, as if it had been chosen: a made-up portrait, or red above and blue below. */
    photo: async (selector, file) => {
      const src = file ? `data:image/jpeg;base64,${readFileSync(file, 'base64')}` : '';
      await evaluate(`(async () => {
        const c = Object.assign(document.createElement('canvas'), { width: 900, height: 1200 });
        const x = c.getContext('2d');
        x.fillStyle = '#d02020'; x.fillRect(0, 0, 900, 600);
        x.fillStyle = '#2040d0'; x.fillRect(0, 600, 900, 600);
        if (${JSON.stringify(src)}) { const i = new Image(); i.src = ${JSON.stringify(src)}; await i.decode(); x.drawImage(i, 0, 0, 900, 900); x.drawImage(c, 0, 890, 900, 10, 0, 890, 900, 310); }
        const files = new DataTransfer();
        files.items.add(new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'photo.png', { type: 'image/png' }));
        const input = document.querySelector(${JSON.stringify(selector)});
        input.files = files.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      })()`);
      await sleep(900);
    },
    /** Screen size; below 1000 px wide the page is told it is a phone or tablet. */
    size: async (width, height, mobile = width < 900) => {
      screen = { width, height, deviceScaleFactor: Number(process.env.SCALE ?? 1), mobile };
      // With a finger as the pointer, and a page that may set its own scale.
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
      return send('Emulation.setDeviceMetricsOverride', screen);
    },
    scheme: (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }),
    /** Opens a path of the site and waits until it has settled. */
    go: async (path, wait = 1100) => {
      await send('Page.navigate', { url: BASE + path });
      await sleep(wait);
    },
    /** Saves a picture of the screen (or the whole page) in OUT and returns its path. */
    shot: async (file, { full = false, clip } = {}) => {
      // The whole page: on a screen as high as the page, so bars at the edge are in their place.
      if (full) {
        const height = Math.ceil(await evaluate('Math.max(innerHeight, document.documentElement.scrollHeight) * visualViewport.scale'));
        await send('Emulation.setDeviceMetricsOverride', { ...screen, height });
        await sleep(450);
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
      if (full) await send('Emulation.setDeviceMetricsOverride', screen);
      writeFileSync(join(OUT, file), Buffer.from(data, 'base64'));
      return join(OUT, file);
    },
    close: () => {
      ws.close();
      proc.kill();
    },
  };
}

/** Collects results as "OK" or "FAIL" lines; `done()` prints them and sets the exit code. */
export function report() {
  const lines = [];
  let failed = 0;
  return {
    check(name, ok, detail = '') {
      if (!ok) failed++;
      lines.push(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? '  (' + detail + ')' : ''}`);
    },
    note(text) {
      lines.push(`     ${text}`);
    },
    done() {
      console.log(lines.join('\n'));
      console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
      process.exit(failed ? 1 : 0);
    },
  };
}
