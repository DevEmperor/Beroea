<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Heart from '@lucide/svelte/icons/heart';
  import { onMount } from 'svelte';
  import { tidy } from '../../shared/clean.ts';
  import { DAYS, MONTHS } from '../../shared/plan.ts';
  import type { Prefs } from '../../shared/types.ts';
  import Avatar from '../components/Avatar.svelte';
  import NotifySettings from '../components/NotifySettings.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Select from '../components/Select.svelte';
  import SizeSetting from '../components/SizeSetting.svelte';
  import Swatches from '../components/Swatches.svelte';
  import Switch from '../components/Switch.svelte';
  import { api, errorText } from '../lib/api.ts';
  import { BIBLESERVER, TOOLS, YOUVERSION, isPartial } from '../lib/bible.ts';
  import { device, motion, setDevice } from '../lib/device.svelte.ts';
  import { choosePicture, pictureAsText } from '../lib/picture.ts';
  import { endpoint, install, isIos, openInstall } from '../lib/push.svelte.ts';
  import { navigate, openSheet, route } from '../lib/router.svelte.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { dayDate, monthLabel, monthOption, startChoices } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import { update } from '../lib/update.svelte.ts';

  const VERSION = __APP_VERSION__;
  let me = $derived(store.me!);
  let prefs = $derived(store.prefs);
  // svelte-ignore state_referenced_locally
  let name = $state(store.me!.name);

  const set = (c: Parameters<typeof store.setMe>[0]) => store.setMe(c).catch((e) => toast(errorText(e)));
  /** The field shows afterwards what was saved. An empty name brings back the one before. */
  async function rename() {
    const typed = name;
    const clean = tidy(typed);
    if (clean && clean !== me.name) await set({ name: clean });
    if (store.me && name === typed) name = store.me.name;
  }
  function pickTool(tool: Prefs['tool']) {
    store.setPrefs({ tool, hints: [...new Set([...prefs.hints, 'tool'])] });
  }

  async function pickPicture(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      await choosePicture(file);
      openSheet({ kind: 'picture' });
    } catch {
      toast('Dieses Bild lässt sich nicht öffnen');
    }
    // So the same file can be chosen once more.
    input.value = '';
  }

  onMount(() => {
    if (route.hash) document.getElementById(route.hash)?.scrollIntoView();
  });

  async function signOut() {
    // What is still waiting goes out first.
    await store.flush();
    try {
      await api('auth/logout', { body: { endpoint: await endpoint() } });
    } catch (e) {
      return void toast(errorText(e));
    }
    store.forget();
    navigate('/', { replace: true });
  }
  async function download() {
    const data = {
      name: me.name,
      email: me.email,
      picture: me.picture ? await pictureAsText(me.picture) : null,
      planStart: monthLabel(prefs.start),
      readings: [...store.ticks.values()].filter((t) => t[1]).sort((a, b) => a[0] - b[0]).map((t) => ({ reading: DAYS[t[0]].title, planned: dayDate(DAYS[t[0]]), readOn: t[3] })),
      ownReading: store.own.filter((o) => !o.deleted).map((o) => ({ title: o.title, read: o.read, of: o.total })),
      quiz: [...store.quiz.values()].map((q) => ({ reading: DAYS[q[0]].title, correct: q[1], of: q[2] })),
      groups: store.groups.map((g) => g.name),
      settings: { ...prefs, notifications: me.notify, showProgress: !!me.share, readQuietly: !!me.quiet },
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'beroea.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
</script>

<div class="head"><h1 tabindex="-1">Einstellungen</h1></div>
<div class="halves">
  <div>
    <section class="card">
      <header><h2>Du</h2></header>
      <div class="pad">
        <div class="face">
          <Avatar name={me.name} color={me.color} picture={me.picture} size={76} />
          <div>
            <div class="acts">
              <label class="btn tight">{me.picture ? 'Ändern' : 'Bild auswählen'}<input class="vh" type="file" accept="image/*" onchange={pickPicture} /></label>
              {#if me.picture}<button class="btn tight" onclick={() => store.setPicture(null).catch((e) => toast(errorText(e)))}>Entfernen</button>{/if}
            </div>
            <p class="soft">Nur deine Gruppen sehen es</p>
          </div>
        </div>
        <label class="field">
          <span>Name</span>
          <input type="text" bind:value={name} maxlength="40" autocomplete="given-name" onchange={rename} />
        </label>
        <p class="lab">Deine Farbe</p>
        <Swatches value={me.color} change={(color) => set({ color })} />
        {#if install.done}<p class="hint">{isIos() ? 'Das Icon auf dem Home-Bildschirm wechselt auf dem iPhone nicht von selbst. Lösche Beröa dort und füge es in Safari noch einmal hinzu.' : 'Das Icon auf dem Startbildschirm zieht nach, das kann ein paar Tage dauern.'}</p>{/if}
      </div>
    </section>

    <section class="card" id="plan">
      <header><h2>Dein Plan</h2></header>
      <div class="set choose" style:--words="190px"><span>Beginnt im<small>Er dauert zwei Jahre, bis {monthLabel(prefs.start + 23)}</small></span>
        <Select label="Beginn des Plans" columns={3} options={startChoices(prefs.start).map((n) => monthOption(n))} value={prefs.start} change={(n) => store.setStart(n)} /></div>
      {#if today().month > 0}
        <div class="set choose" style:--words="190px"><span>Offenes zählt ab<small>Was davor liegt, musst du nicht nachholen</small></span>
          <Select
            label="Offenes zählt ab"
            columns={3}
            options={MONTHS.slice(0, Math.max(today().month, prefs.startMonth) + 1).map((m) => monthOption(prefs.start + m.id, m.id))}
            value={prefs.startMonth}
            change={(startMonth) => store.setPrefs({ startMonth })}
          /></div>
      {/if}
    </section>

    <section class="card" id="reading">
      <header><h2>Womit du liest</h2></header>
      <div class="pad">
        <div class="opts" role="radiogroup" aria-label="Womit du liest">
          {#each Object.entries(TOOLS) as [id, t] (id)}
            <button role="radio" aria-checked={prefs.tool === id} onclick={() => pickTool(id as Prefs['tool'])}><span>{t.name}<small>{t.hint}</small></span></button>
          {/each}
        </div>
      </div>
      {#if prefs.tool === 'bibleserver'}
        <div class="set choose"><span>Übersetzung{#if isPartial(prefs)}<small>Was es darin noch nicht gibt, öffnet sich in Luther 2017</small>{/if}</span>
          <Select label="Übersetzung" options={Object.entries(BIBLESERVER).map(([value, label]) => ({ value, label }))} value={prefs.bibleserver} change={(bibleserver) => store.setPrefs({ bibleserver })} /></div>
      {:else if prefs.tool === 'youversion'}
        <div class="set choose"><span>Übersetzung{#if isPartial(prefs)}<small>Was es darin noch nicht gibt, öffnet sich in Hoffnung für alle</small>{/if}</span>
          <Select label="Übersetzung" options={Object.entries(YOUVERSION).map(([value, n]) => ({ value, label: n[1] }))} value={prefs.youversion} change={(youversion) => store.setPrefs({ youversion })} /></div>
      {/if}
    </section>

    <section class="card">
      <header><h2>Darstellung</h2></header>
      <div class="pad">
        <Segmented label="Darstellung" options={[['light', 'Hell'], ['dark', 'Dunkel'], ['auto', 'Automatisch']]} value={device.theme} change={(theme) => setDevice({ theme })} />
      </div>
      <SizeSetting />
      <Switch on={motion()} change={(v) => setDevice({ motion: v })} hint="Gilt nur für dieses Gerät">Animationen</Switch>
      <Switch on={prefs.watchword} change={(v) => store.setPrefs({ watchword: v })}>Die Losungen zeigen</Switch>
      <Switch on={prefs.videos} change={(v) => store.setPrefs({ videos: v })} hint="Vom BibleProject, auf YouTube">Überblicksvideos zu den Büchern</Switch>
      <Switch on={prefs.quiz} change={(v) => store.setPrefs({ quiz: v })}>Quiz nach dem Lesen</Switch>
    </section>
  </div>

  <div>
    <section class="card" id="notifications">
      <header><h2>Mitteilungen</h2></header>
      <NotifySettings />
    </section>

    <section class="card">
      <header><h2>Was deine Gruppe sieht</h2></header>
      <Switch on={me.share === 1} change={(v) => set({ share: v ? 1 : 0 })} hint="Wie weit du bist und wann du zuletzt gelesen hast">Meinen Fortschritt zeigen</Switch>
      <Switch on={me.quiet === 1} change={(v) => set({ quiet: v ? 1 : 0 })} hint="Niemand sieht oder erfährt, dass du gerade liest">Still lesen</Switch>
    </section>

    <section class="card">
      <header><h2>Konto</h2></header>
      <button class="set" onclick={() => openSheet({ kind: 'email' })}>
        <span>E-Mail-Adresse ändern<small class="mail">{me.pendingEmail ? `${me.pendingEmail} ist noch nicht bestätigt, bis dahin gilt ${me.email}` : `${me.email}${me.emailVerified ? '' : ', noch nicht bestätigt'}`}</small></span><ChevronRight />
      </button>
      {#if !me.emailVerified || me.pendingEmail}<button class="set" onclick={() => openSheet({ kind: 'confirm' })}><span>E-Mail-Adresse bestätigen<small>Der Link ist unterwegs, sieh auch im Spam-Ordner nach</small></span><ChevronRight /></button>{/if}
      <button class="set" onclick={() => openSheet({ kind: 'password' })}><span>{me.password === false ? 'Passwort festlegen' : 'Passwort ändern'}{#if me.password === false}<small>Bisher meldest du dich mit einem Code per E-Mail an</small>{/if}</span><ChevronRight /></button>
      {#if !install.done}<button class="set" onclick={openInstall}><span>Auf den Startbildschirm legen</span><ChevronRight /></button>{/if}
      <button class="set" onclick={download}><span>Fortschritt als Datei sichern</span></button>
      <button class="set" onclick={signOut}><span>Abmelden</span></button>
      <button class="set" onclick={() => openSheet({ kind: 'delete' })}><span>Konto löschen</span><ChevronRight /></button>
    </section>

    <section class="card">
      <header><h2>Über Beröa</h2></header>
      <p class="pad soft">In Beröa forschten die Leute täglich in der Schrift, ob es sich so verhielte. So steht es in Apostelgeschichte 17, Vers 11.</p>
      <a class="set" href="/imprint"><span>Impressum</span><ChevronRight /></a>
      <a class="set" href="/privacy"><span>Datenschutz</span><ChevronRight /></a>
      <a class="set" href="https://github.com/DevEmperor/Beroea" target="_blank" rel="noopener noreferrer"><span>Quellcode auf GitHub</span></a>
      <a class="set" href="mailto:contact@devemperor.net"><span>Fragen oder Ideen<small>contact@devemperor.net</small></span></a>
      {#if update.available}
        <button class="set" onclick={() => location.reload()}><span>Eine neue Version ist da<small>Tippe hier, um die Seite neu zu laden</small></span></button>
      {:else}
        <p class="set soft">Version {VERSION}</p>
      {/if}
      <p class="made soft">
        <span lang="en">Made with <Heart role="img" aria-label="love" /> by DevEmperor (Jannis Zahn)</span>
        <em lang="la">Soli Deo Gloria</em>
      </p>
    </section>
  </div>
</div>

<style>
  .halves {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .face {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 4px 0 20px;
  }
  .face label {
    position: relative;
    cursor: pointer;
  }
  .face label:focus-within {
    outline: 2.5px solid var(--accent-text);
    outline-offset: 2px;
  }
  .face p {
    margin-top: 7px;
    font-size: 15px;
  }
  .lab {
    font-weight: 600;
    margin-bottom: 9px;
  }
  .pad .hint {
    margin-top: 8px;
  }
  .made {
    display: grid;
    gap: 4px;
    padding: 18px 18px 20px;
    border-top: 1px solid var(--line);
    font-size: 15px;
    text-align: center;
  }
  .made :global(svg) {
    width: 1.05em;
    height: 1.05em;
    vertical-align: -0.16em;
    color: #e5383b;
    fill: currentColor;
  }
  .mail {
    overflow-wrap: anywhere;
  }
  section[id] {
    scroll-margin-top: 90px;
  }
  @media (min-width: 1000px) {
    .halves {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      align-items: start;
    }
  }
</style>
