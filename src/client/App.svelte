<script lang="ts">
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Calendar from '@lucide/svelte/icons/calendar-days';
  import History from '@lucide/svelte/icons/history';
  import LibraryBig from '@lucide/svelte/icons/library-big';
  import Settings from '@lucide/svelte/icons/settings';
  import Users from '@lucide/svelte/icons/users';
  import Wrench from '@lucide/svelte/icons/wrench';
  import { onMount, tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import AccountSheets from './components/AccountSheets.svelte';
  import Avatar from './components/Avatar.svelte';
  import ColorSheet from './components/ColorSheet.svelte';
  import DaySheet from './components/DaySheet.svelte';
  import GroupSheet from './components/GroupSheet.svelte';
  import InstallSheet from './components/InstallSheet.svelte';
  import InviteSheet from './components/InviteSheet.svelte';
  import Lazy from './components/Lazy.svelte';
  import Mark from './components/Mark.svelte';
  import BookFeast from './components/BookFeast.svelte';
  import Broken from './components/Broken.svelte';
  import BookSheet from './components/BookSheet.svelte';
  import Feast from './components/Feast.svelte';
  import MemberSheet from './components/MemberSheet.svelte';
  import NewGroupSheet from './components/NewGroupSheet.svelte';
  import OwnSheet from './components/OwnSheet.svelte';
  import PictureSheet from './components/PictureSheet.svelte';
  import RemindSheet from './components/RemindSheet.svelte';
  import StartSheet from './components/StartSheet.svelte';
  import Toasts from './components/Toasts.svelte';
  import ToolSheet from './components/ToolSheet.svelte';
  import { today } from './lib/clock.svelte.ts';
  import { cover } from './lib/cover.svelte.ts';
  import { setEdge } from './lib/device.svelte.ts';
  import { Admin, AdminGroupSheet, AdminUserSheet, LibraryContents, LibraryPart, LibraryView } from './lib/lazy.svelte.ts';
  import { checkPush } from './lib/push.svelte.ts';
  import { prepareQuiz } from './lib/quiz.ts';
  import { closeSheet, match, navigate, openSheet, route } from './lib/router.svelte.ts';
  import { openBefore, openThisMonth, store } from './lib/store.svelte.ts';
  import { clearToasts, toast } from './lib/toasts.svelte.ts';
  import Auth from './views/Auth.svelte';
  import Group from './views/Group.svelte';
  import Invite from './views/Invite.svelte';
  import Legal from './views/Legal.svelte';
  import Plan from './views/Plan.svelte';
  import Print from './views/Print.svelte';
  import Quiz from './views/Quiz.svelte';
  import Review from './views/Review.svelte';
  import SettingsView from './views/Settings.svelte';
  import Start from './views/Start.svelte';
  import Today from './views/Today.svelte';
  import Token from './views/Token.svelte';

  /** `wide`: only in the side bar. On a phone the picture at the top leads to the settings. */
  let tabs = $derived([
    { path: '/', name: 'Heute', icon: BookOpen },
    { path: '/plan', name: 'Plan', icon: Calendar },
    { path: '/group', name: 'Gruppe', icon: Users },
    { path: '/review', name: 'Rückblick', icon: History },
    ...(store.me?.library ? [{ path: '/library', name: store.me.library.short, icon: LibraryBig }] : []),
    { path: '/settings', name: 'Einstellungen', icon: Settings, wide: true },
    ...(store.me?.admin ? [{ path: '/admin', name: 'Verwaltung', icon: Wrench, wide: true }] : []),
  ]);
  const TITLES: Record<string, string> = {
    '/': 'Beröa', '/plan': 'Plan', '/group': 'Gruppe', '/review': 'Rückblick', '/settings': 'Einstellungen', '/login': 'Anmelden', '/register': 'Konto anlegen',
    '/forgot-password': 'Passwort vergessen', '/imprint': 'Impressum', '/privacy': 'Datenschutz', '/plan/print': 'Die Bibel in zwei Jahren',
  };
  let part = $derived(match('/library/:part')?.part);
  let tab = $derived(tabs.findIndex((t) => t.path === (part ? '/library' : route.path)));
  let quizDay = $derived.by(() => {
    const id = Number(match('/quiz/:day')?.day);
    return Number.isInteger(id) && id >= 0 && id < 360 ? id : null;
  });
  let inviteCode = $derived(match('/invite/:code')?.code);
  let inside = $derived(store.phase === 'ready' && tab >= 0);
  /** Pages everyone may see. Everything else needs an account. */
  let open = $derived(
    inviteCode !== undefined || ['/imprint', '/privacy', '/plan/print', '/confirm', '/reset-password'].includes(route.path),
  );
  const AUTH: Record<string, 'login' | 'register' | 'forgot'> = { '/login': 'login', '/register': 'register', '/forgot-password': 'forgot' };

  $effect(() => {
    const name = quizDay !== null ? 'Quiz' : (TITLES[route.path] ?? tabs[tab]?.name ?? 'Beröa');
    document.title = name === 'Beröa' ? name : `${name}, Beröa`;
  });
  // Nobody signed in, or signed in already: the right page instead of an empty one.
  $effect(() => {
    // On the way to another page already.
    if (route.path !== location.pathname) return;
    if (store.phase === 'guest' && !open && !AUTH[route.path] && route.path !== '/') navigate('/login', { replace: true });
    if (store.phase === 'ready' && (AUTH[route.path] || (!open && tab < 0 && quizDay === null))) navigate('/', { replace: true });
  });
  // After changing the page the focus stands at its beginning, for keyboard and screen reader.
  let first = true;
  $effect(() => {
    void route.path;
    if (first) return void (first = false);
    clearToasts();
    void tick().then(() => document.querySelector<HTMLElement>('main h1[tabindex]')?.focus({ preventScroll: true }));
  });

  // Number on the icon of the installed app: what is still to be read today, with everything left open.
  $effect(() => {
    if (store.phase !== 'ready' || !navigator.setAppBadge) return;
    const t = today();
    const n = openBefore().length + openThisMonth().length + (t.day && !store.done.has(t.day.id) ? 1 : 0);
    void (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  });
  $effect(() => {
    if (store.phase !== 'ready') return;
    void checkPush();
    const day = today().day;
    if (day && store.prefs.quiz) setTimeout(() => prepareQuiz(day), 3000);
  });

  /** A notification leads to "/?read=38": show that reading. "/?install": see openInstall in lib/push. */
  function follow() {
    if (store.phase !== 'ready') return;
    if (route.search.has('install')) {
      navigate('/', { replace: true });
      return openSheet({ kind: 'install' });
    }
    const wanted = route.search.get('read');
    if (wanted === null) return;
    const id = Number(wanted);
    navigate('/', { replace: true });
    if (Number.isInteger(id) && id >= 0 && id < 360) openSheet({ kind: 'day', day: id });
  }
  $effect(follow);
  onMount(() => {
    void store.refresh();
    navigator.serviceWorker?.addEventListener('message', (e) => {
      const to = (e.data as { open?: string } | null)?.open;
      if (typeof to !== 'string') return;
      const url = new URL(to);
      if (url.origin === location.origin) navigate(url.pathname + url.search);
    });
  });

  /** A sheet that cannot be drawn goes away again, the page below it stays. */
  function sheetFailed(e?: unknown) {
    if (e) console.error(e);
    closeSheet();
    toast('Das ließ sich nicht öffnen. Lade Beröa neu, wenn es wieder passiert.');
  }

  // On a page with a large picture the header lies on it. It gets a ground of its own as soon as the page is
  // scrolled: the darkest tone while the picture is still behind it, afterwards the ground of the page.
  let y = $state(0);
  const phone = new MediaQuery('max-width: 899px');
  let onPicture = $derived(phone.current && cover.height > 0 && y < cover.height - 62);
  $effect(() => setEdge(onPicture ? (y > 8 ? 0 : cover.tone) : null));

  // The light behind the chosen tab glides over, its front edge first.
  let bar = $state<HTMLElement>();
  let lastA = 0;
  let pill = $state({ a: 0, z: 0, ready: false, forward: true });
  let size = $state({ w: 0, h: 0 });
  $effect(() => {
    void size.w;
    void size.h;
    const el = bar?.querySelectorAll<HTMLElement>('a.tab')[tab];
    if (!el?.offsetWidth || !bar) return void (pill = { a: 0, z: 0, ready: false, forward: true });
    const upright = matchMedia('(min-width: 900px)').matches;
    const a = upright ? el.offsetTop : el.offsetLeft;
    const z = upright ? bar.clientHeight - a - el.offsetHeight : bar.clientWidth - a - el.offsetWidth;
    pill = { a, z, ready: true, forward: a > lastA };
    lastA = a;
  });
</script>

<svelte:window bind:scrollY={y} />

{#if store.phase === 'loading'}
  <div class="wait"><p class="soft">Beröa wird geladen</p></div>
{:else if inside && !open}
  <div class="app">
    <nav bind:this={bar} bind:clientWidth={size.w} bind:clientHeight={size.h} aria-label="Hauptmenü" style:--tabs={tabs.filter((t) => !t.wide).length}>
      <a class="brand" href="/" tabindex="-1" aria-hidden="true"><Mark size={32} />Beröa</a>
      <i class={['pill', { ready: pill.ready, forward: pill.forward }]} style:--a="{pill.a}px" style:--z="{pill.z}px"></i>
      {#each tabs as t, i (t.path)}
        <a class={['tab', { wide: t.wide }]} href={t.path} aria-current={tab === i ? 'page' : undefined}><t.icon /><span>{t.name}</span></a>
      {/each}
    </nav>
    <div class={['top', { light: onPicture, deep: onPicture && y > 8 }]} data-ground={onPicture ? `--t${y > 8 ? 0 : cover.tone}` : undefined}>
      <div class="line">
        <a class="brand" href="/"><Mark size={29} />Beröa</a>
        {#if !store.online}<span class="off">Ohne Verbindung</span>{/if}
        <a class="me" href="/settings" aria-label="Einstellungen" aria-current={route.path === '/settings' ? 'page' : undefined}><Avatar name={store.me!.name} color={store.me!.color} picture={store.me!.picture} live={!!store.reading} size={34} /></a>
      </div>
    </div>
    <main>
      <svelte:boundary onerror={(e) => console.error(e)}>
        {#if route.path === '/plan'}<Plan />
        {:else if route.path === '/group'}<Group />
        {:else if route.path === '/review'}<Review />
        {:else if route.path === '/settings'}<SettingsView />
        {:else if part}{#key part}<Lazy of={LibraryPart} props={{ id: part }} />{/key}
        {:else if route.path === '/library'}<Lazy of={LibraryView} props={{}} />
        {:else if route.path === '/admin'}<Lazy of={Admin} props={{}} />
        {:else}<Today />{/if}
        {#snippet failed(_, reset)}<Broken {reset} />{/snippet}
      </svelte:boundary>
    </main>
  </div>
{:else}
  <main class="plain">
    {#if inviteCode !== undefined}{#key inviteCode}<Invite code={inviteCode} />{/key}
    {:else if route.path === '/imprint'}<Legal page="imprint" />
    {:else if route.path === '/privacy'}<Legal page="privacy" />
    {:else if route.path === '/plan/print'}<Print />
    {:else if route.path === '/confirm'}<Token mode="verify" />
    {:else if route.path === '/reset-password'}<Token mode="reset" />
    {:else if store.phase === 'ready' && quizDay !== null}<div class="room">{#key quizDay}<Quiz id={quizDay} />{/key}</div>
    {:else if AUTH[route.path]}<Auth mode={AUTH[route.path]} />
    {:else if store.phase === 'guest'}<Start />{/if}
  </main>
{/if}

{#if store.phase === 'ready' && route.sheet}
  {const s = $derived(route.sheet)}
  {#key JSON.stringify(s)}
    <svelte:boundary onerror={sheetFailed}>
      {#if s.kind === 'day'}<DaySheet id={s.day} />
      {:else if s.kind === 'book'}<BookSheet book={s.book} />
      {:else if s.kind === 'feast'}<Feast month={s.month} books={s.books} all={s.all} />
      {:else if s.kind === 'own'}<OwnSheet />
      {:else if s.kind === 'invite'}<InviteSheet id={s.group} />
      {:else if s.kind === 'new-group'}<NewGroupSheet />
      {:else if s.kind === 'group'}<GroupSheet id={s.group} />
      {:else if s.kind === 'member'}<MemberSheet id={s.group} user={s.user} />
      {:else if s.kind === 'install'}<InstallSheet />
      {:else if s.kind === 'color'}<ColorSheet />
      {:else if s.kind === 'picture'}<PictureSheet />
      {:else if s.kind === 'start'}<StartSheet />
      {:else if s.kind === 'tool'}<ToolSheet />
      {:else if s.kind === 'remind'}<RemindSheet />
      {:else if s.kind === 'library'}<Lazy of={LibraryContents} props={{ id: s.part, now: s.now }} quiet onfail={sheetFailed} />
      {:else if s.kind === 'admin-user'}<Lazy of={AdminUserSheet} props={{ id: s.user }} quiet onfail={sheetFailed} />
      {:else if s.kind === 'admin-group'}<Lazy of={AdminGroupSheet} props={{ id: s.group }} quiet onfail={sheetFailed} />
      {:else}<AccountSheets kind={s.kind} />{/if}
    </svelte:boundary>
  {/key}
{/if}
{#if store.phase === 'ready'}<svelte:boundary onerror={(e) => console.error(e)}><BookFeast /></svelte:boundary>{/if}
<Toasts />

<style>
  .wait {
    display: grid;
    place-items: center;
    min-height: calc(100dvh / var(--zoom));
  }
  /* Usually it is over before anybody could read this. */
  .wait p {
    visibility: hidden;
    animation-name: late;
    animation-delay: 2.5s;
    animation-duration: 1ms;
    animation-fill-mode: forwards;
  }
  @keyframes late {
    to {
      visibility: visible;
    }
  }
  .app {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .top {
    position: sticky;
    top: 0;
    z-index: 20;
    background: var(--ground);
    height: var(--bar);
    padding: calc(8px + env(safe-area-inset-top, 0px)) 16px 6px;
  }
  .top.light {
    background: none;
    color: #fff;
  }
  /* A layer of its own that is faded in, so the colours do not jump. */
  .top::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--t0);
    opacity: 0;
  }
  .top.light::before {
    transition: opacity 0.25s;
  }
  .top.deep::before {
    opacity: 1;
  }
  .top.light .off {
    color: rgb(255 255 255 / 0.85);
  }
  .line {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 48px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 740;
    font-size: 24px;
    font-stretch: 88%;
    text-decoration: none;
    min-height: 44px;
  }
  .me {
    margin-inline-start: auto;
    margin-inline-end: -5px;
    padding: 5px;
    border-radius: 50%;
    text-decoration: none;
  }
  .me:focus-visible {
    border-radius: 50%;
  }
  .off {
    font-size: 15px;
    color: var(--soft);
    margin-inline-start: auto;
  }
  .off + .me {
    margin-inline-start: 0;
  }
  main {
    padding: 14px 16px calc(104px + var(--safe-b));
    max-width: var(--wide);
    width: 100%;
  }
  main.plain {
    padding: 0;
    max-width: none;
  }
  .room {
    padding: 14px 16px calc(40px + var(--safe-b));
  }

  nav {
    position: fixed;
    inset: auto 0 0;
    z-index: 30;
    display: grid;
    grid-template-columns: repeat(var(--tabs), minmax(0, 1fr));
    padding: 7px 8px calc(7px + var(--safe-b));
    background: var(--paper);
    border-top: 1px solid var(--line);
  }
  nav .brand,
  nav .wide {
    display: none;
  }
  .tab {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 7px 0 5px;
    border-radius: 14px;
    font-size: 14px;
    line-height: 1.25;
    color: var(--soft);
    text-decoration: none;
    transition: color 0.25s;
  }
  .tab :global(svg) {
    transition: transform 0.35s var(--spring);
  }
  .tab:active :global(svg) {
    transform: scale(0.88);
  }
  .tab[aria-current] {
    color: var(--accent-text);
    font-weight: 620;
  }
  .pill {
    position: absolute;
    left: var(--a);
    right: var(--z);
    top: 7px;
    height: 50px;
    border-radius: 14px;
    background: var(--accent-wash);
    opacity: 0;
  }
  .pill.ready {
    opacity: 1;
    transition:
      left 0.24s var(--out),
      right 0.42s var(--out),
      top 0.24s var(--out),
      bottom 0.42s var(--out),
      background-color 0.3s;
  }
  .pill.ready.forward {
    transition:
      left 0.42s var(--out),
      right 0.24s var(--out),
      top 0.42s var(--out),
      bottom 0.24s var(--out),
      background-color 0.3s;
  }
  /* On the smallest phones the names would touch each other. */
  @media (max-width: 379px) {
    .tab {
      font-size: 13px;
    }
  }

  @media (min-width: 900px) {
    .app {
      grid-template-columns: 226px minmax(0, 1fr);
      max-width: 1360px;
      margin: 0 auto;
    }
    nav {
      position: sticky;
      top: 0;
      inset-block-end: auto;
      height: calc(100dvh / var(--zoom));
      grid-template-columns: 1fr;
      grid-auto-rows: max-content;
      align-content: start;
      gap: 3px;
      padding: 20px 14px;
      background: none;
      border: 0;
    }
    nav .brand {
      display: flex;
      padding: 0 10px;
      margin-bottom: 20px;
    }
    nav .wide {
      display: flex;
    }
    .tab {
      flex-direction: row;
      gap: 13px;
      height: 47px;
      padding: 0 13px;
      font-size: 17px;
    }
    .pill {
      left: 14px;
      right: 14px;
      top: var(--a);
      bottom: var(--z);
      height: auto;
      background: var(--paper);
      box-shadow: var(--shade);
    }
    /* The side bar has all of it. */
    .top {
      display: none;
    }
    main {
      padding: 30px 32px 60px 16px;
      max-width: none;
    }
    .room {
      padding-top: 40px;
    }
  }
  @media (min-width: 900px) and (hover: hover) {
    .tab:not([aria-current]):hover {
      color: var(--ink);
    }
  }
  /* On paper the menu would lie over the page. */
  @media print {
    nav,
    .top {
      display: none;
    }
    .app {
      display: block;
    }
  }
</style>
