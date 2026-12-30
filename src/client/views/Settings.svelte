<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { onMount } from 'svelte';
  import { DAYS, dayDate, MONTH_NAMES, MONTHS } from '../../shared/plan.ts';
  import type { Prefs } from '../../shared/types.ts';
  import NotifySettings from '../components/NotifySettings.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Swatches from '../components/Swatches.svelte';
  import Switch from '../components/Switch.svelte';
  import { api, errorText } from '../lib/api.ts';
  import { BIBLESERVER, TOOLS, YOUVERSION, isPartial } from '../lib/bible.ts';
  import { device, motion, setDevice } from '../lib/device.svelte.ts';
  import { endpoint, install } from '../lib/push.svelte.ts';
  import { navigate, openSheet, route } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import { update } from '../lib/update.svelte.ts';

  const VERSION = __APP_VERSION__;
  let me = $derived(store.me!);
  let prefs = $derived(store.prefs);
  // svelte-ignore state_referenced_locally
  let name = $state(store.me!.name);

  const set = (c: Parameters<typeof store.setMe>[0]) => store.setMe(c).catch((e) => toast(errorText(e)));
  function pickTool(tool: Prefs['tool']) {
    store.setPrefs({ tool, hints: [...new Set([...prefs.hints, 'tool'])] });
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
  async function resend() {
    try {
      await api('auth/resend', { method: 'POST' });
      toast(`Wir haben noch einen Link an ${me.pendingEmail ?? me.email} geschickt`);
    } catch (e) {
      toast(errorText(e));
    }
  }
  function download() {
    const data = {
      name: me.name,
      email: me.email,
      lesungen: [...store.ticks.values()].filter((t) => t[1]).sort((a, b) => a[0] - b[0]).map((t) => ({ lesung: DAYS[t[0]].title, vorgesehen: dayDate(DAYS[t[0]]), gelesenAm: t[3] })),
      eigenesLesen: store.own.filter((o) => !o.deleted).map((o) => ({ titel: o.title, gelesen: o.read, von: o.total })),
      quiz: [...store.quiz.values()].map((q) => ({ lesung: DAYS[q[0]].title, richtig: q[1], von: q[2] })),
      gruppen: store.groups.map((g) => g.name),
      einstellungen: { ...prefs, mitteilungen: me.notify, fortschrittZeigen: !!me.share, stillLesen: !!me.quiet },
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'beroea-fortschritt.json';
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
        <label class="field">
          <span>Name</span>
          <input type="text" bind:value={name} maxlength="40" autocomplete="given-name" onchange={() => (name.trim() ? name.trim() !== me.name && set({ name }) : (name = me.name))} />
        </label>
        <p class="lab">Farbe deines Buchschnitts</p>
        <Swatches value={me.color} change={(color) => set({ color })} />
      </div>
    </section>

    <section class="card" id="lesen">
      <header><h2>Womit du liest</h2></header>
      <div class="pad">
        <div class="opts" role="radiogroup" aria-label="Womit du liest">
          {#each Object.entries(TOOLS) as [id, t] (id)}
            <button role="radio" aria-checked={prefs.tool === id} onclick={() => pickTool(id as Prefs['tool'])}><span>{t.name}<small>{t.hint}</small></span></button>
          {/each}
        </div>
      </div>
      {#if prefs.tool === 'bibleserver'}
        <label class="set"><span>Übersetzung{#if isPartial(prefs)}<small>Was es darin noch nicht gibt, öffnet sich in Luther 2017</small>{/if}</span>
          <select value={prefs.bibleserver} onchange={(e) => store.setPrefs({ bibleserver: e.currentTarget.value })}>
            {#each Object.entries(BIBLESERVER) as [id, n] (id)}<option value={id}>{n}</option>{/each}
          </select></label>
      {:else if prefs.tool === 'youversion'}
        <label class="set"><span>Übersetzung{#if isPartial(prefs)}<small>Was es darin noch nicht gibt, öffnet sich in Hoffnung für alle</small>{/if}</span>
          <select value={prefs.youversion} onchange={(e) => store.setPrefs({ youversion: e.currentTarget.value })}>
            {#each Object.entries(YOUVERSION) as [id, n] (id)}<option value={id}>{n[1]}</option>{/each}
          </select></label>
      {/if}
      <label class="set" style:--words="230px"><span>Dein Plan beginnt im<small>Was davor liegt, gilt nicht als offen</small></span>
        <select value={prefs.startMonth} onchange={(e) => store.setPrefs({ startMonth: Number(e.currentTarget.value) })}>
          {#each MONTHS as m (m.id)}<option value={m.id}>{MONTH_NAMES[m.m - 1]} {m.year}</option>{/each}
        </select></label>
    </section>

    <section class="card">
      <header><h2>Darstellung</h2></header>
      <div class="pad">
        <Segmented label="Darstellung" options={[['light', 'Hell'], ['dark', 'Dunkel'], ['auto', 'Automatisch']]} value={device.theme} change={(theme) => setDevice({ theme })} />
      </div>
      <Switch on={motion()} change={(v) => setDevice({ motion: v })} hint="Gilt nur für dieses Gerät">Animationen</Switch>
      <Switch on={prefs.watchword} change={(v) => store.setPrefs({ watchword: v })}>Die Losungen zeigen</Switch>
      <Switch on={prefs.videos} change={(v) => store.setPrefs({ videos: v })} hint="Vom BibleProject, auf YouTube">Überblicksvideos zu den Büchern</Switch>
      <Switch on={prefs.quiz} change={(v) => store.setPrefs({ quiz: v })}>Quiz nach dem Lesen</Switch>
    </section>
  </div>

  <div>
    <section class="card" id="mitteilungen">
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
      {#if !me.emailVerified || me.pendingEmail}<button class="set" onclick={resend}><span>Link zum Bestätigen noch einmal schicken</span></button>{/if}
      <button class="set" onclick={() => openSheet({ kind: 'password' })}><span>Passwort ändern</span><ChevronRight /></button>
      {#if !install.done}<button class="set" onclick={() => openSheet({ kind: 'install' })}><span>Auf den Startbildschirm legen</span><ChevronRight /></button>{/if}
      <button class="set" onclick={download}><span>Fortschritt als Datei sichern</span></button>
      <button class="set" onclick={signOut}><span>Abmelden</span></button>
      <button class="set" onclick={() => openSheet({ kind: 'delete' })}><span>Konto löschen</span><ChevronRight /></button>
    </section>

    <section class="card">
      <header><h2>Über Beröa</h2></header>
      <p class="pad soft">In Beröa forschten die Leute täglich in der Schrift, ob es sich so verhielte. So steht es in Apostelgeschichte 17, Vers 11.</p>
      <a class="set" href="/impressum"><span>Impressum</span><ChevronRight /></a>
      <a class="set" href="/datenschutz"><span>Datenschutz</span><ChevronRight /></a>
      <a class="set" href="https://github.com/DevEmperor/Beroea" target="_blank" rel="noopener noreferrer"><span>Quellcode auf GitHub</span></a>
      <a class="set" href="mailto:contact@devemperor.net"><span>Fragen oder Ideen<small>contact@devemperor.net</small></span></a>
      {#if update.available}
        <button class="set" onclick={() => location.reload()}><span>Eine neue Version ist da<small>Tippe hier, um die Seite neu zu laden</small></span></button>
      {:else}
        <p class="set soft">Version {VERSION}</p>
      {/if}
    </section>
  </div>
</div>

<style>
  .halves {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .lab {
    font-weight: 600;
    margin-bottom: 9px;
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
