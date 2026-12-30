<script lang="ts">
  import Pencil from '@lucide/svelte/icons/pencil';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import type { Member } from '../../shared/types.ts';
  import { unpackDays } from '../../shared/types.ts';
  import Avatar from '../components/Avatar.svelte';
  import JoinByLink from '../components/JoinByLink.svelte';
  import MiniEdge from '../components/MiniEdge.svelte';
  import NotifySettings from '../components/NotifySettings.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Switch from '../components/Switch.svelte';
  import { errorText } from '../lib/api.ts';
  import { clock, today } from '../lib/clock.svelte.ts';
  import { capital, list, when, word } from '../lib/format.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { readingOf, store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';

  let picked = $state(sessionStorage.getItem('beroea.group') ?? '');
  let group = $derived(store.groups.find((g) => g.id === picked) ?? store.groups[0]);
  let me = $derived(store.me!);
  let day = $derived(today().day);

  let members = $derived(
    group
      ? [...group.members].sort((a, b) => Number(b.id === me.id) - Number(a.id === me.id) || Number(!!readingOf(b)) - Number(!!readingOf(a)) || (b.last ?? 0) - (a.last ?? 0))
      : [],
  );
  /** Who has done today's reading, in one sentence. */
  let summary = $derived.by(() => {
    if (!day) return '';
    const read = members.filter((m) => (m.id === me.id ? store.done : unpackDays(m.bits)).has(day.id));
    const mine = read.some((m) => m.id === me.id);
    if (!read.length) return `${day.title} ist heute noch bei allen offen`;
    if (read.length === members.length) return `${day.title} habt ihr alle gelesen`;
    if (read.length > 3) return `${capital(word(read.length))} von ${word(members.length)} haben ${day.title} schon gelesen`;
    const names = list([...(mine ? ['du'] : []), ...read.filter((m) => m.id !== me.id).map((m) => m.name)]);
    return `${capital(names)} ${mine ? (read.length === 1 ? 'hast' : 'habt') : read.length === 1 ? 'hat' : 'haben'} ${day.title} schon gelesen`;
  });

  function status(m: Member): string {
    const r = readingOf(m);
    if (r) return `Liest gerade ${r.label}`;
    if (!m.share && m.id !== me.id) return 'Zeigt den Fortschritt nicht';
    const days = m.id === me.id ? store.done : unpackDays(m.bits);
    if (day && days.has(day.id) && m.last) return m.lastOn === today().key ? `Hat ${when(m.last, clock.real)} gelesen` : 'Ist für heute schon fertig';
    if (m.last) return `Zuletzt gelesen ${when(m.last, clock.real)}`;
    return 'Hat noch nicht angefangen';
  }
  const set = (c: Parameters<typeof store.setMe>[0]) => store.setMe(c).catch((e) => toast(errorText(e)));
</script>

{#if !group}
  <h1 tabindex="-1">Zusammen lesen</h1>
  <p class="lead">In einer Gruppe seht ihr, wer gerade liest und wie weit ihr seid. Jeder kann Freunde über einen Link dazuholen.</p>
  <div class="acts"><button class="btn main" onclick={() => openSheet({ kind: 'new-group' })}><UserPlus />Gruppe anlegen</button></div>
  <JoinByLink />
{:else}
  <div class="head">
    <h1 tabindex="-1">{group.name}</h1>
    <button class="icon end" aria-label="Gruppe verwalten" onclick={() => openSheet({ kind: 'group', group: group.id })}><Pencil /></button>
  </div>
  {#if store.groups.length > 1}
    <div class="switch"><Segmented label="Gruppe" options={store.groups.map((g) => [g.id, g.name])} value={group.id} change={(id) => ((picked = id), sessionStorage.setItem('beroea.group', id))} /></div>
  {/if}
  <div class="cols">
    <div>
      {#if day && members.length > 1}
        <p class="lead">{summary}</p>
      {/if}
      <section class="card">
        <ul>
          {#each members as m (m.id)}
            {const days = $derived(m.id === me.id ? store.done : unpackDays(m.bits))}
            <li>
              <button onclick={() => openSheet({ kind: 'member', group: group.id, user: m.id })}>
                <Avatar name={m.name} color={m.color} live={!!readingOf(m)} />
                <span class="words"><b>{m.id === me.id ? 'Du' : m.name}</b><small>{status(m)}</small></span>
                {#if m.share || m.id === me.id}<span class="share">{days.size === 1 ? 'eine Lesung' : `${days.size} Lesungen`}</span>{/if}
              </button>
              {#if m.share || m.id === me.id}<div class="way"><MiniEdge {days} color={m.color} label="{days.size} von 360 Lesungen" /></div>{/if}
            </li>
          {/each}
        </ul>
        {#if members.length === 1}
          <div class="alone"><p>Noch bist du allein in der Gruppe</p><button class="btn main" onclick={() => openSheet({ kind: 'invite', group: group.id })}><UserPlus />Freunde einladen</button></div>
        {:else}
          <button class="more" onclick={() => openSheet({ kind: 'invite', group: group.id })}><span><UserPlus /></span>Freunde einladen</button>
        {/if}
      </section>
      <button class="link" onclick={() => openSheet({ kind: 'new-group' })}>Noch eine Gruppe anlegen</button>
    </div>
    <div>
      <section class="card">
        <header><h2>Mitteilungen</h2></header>
        <NotifySettings />
      </section>
      <section class="card">
        <header><h2>Was die anderen sehen</h2></header>
        <Switch on={me.share === 1} change={(v) => set({ share: v ? 1 : 0 })} hint="Wie weit du bist und wann du zuletzt gelesen hast">Meinen Fortschritt zeigen</Switch>
        <Switch on={me.quiet === 1} change={(v) => set({ quiet: v ? 1 : 0 })} hint="Niemand sieht oder erfährt, dass du gerade liest">Still lesen</Switch>
      </section>
    </div>
  </div>
{/if}

<style>
  .lead {
    color: var(--soft);
    margin: 0 0 18px;
    max-width: 34em;
    text-wrap: pretty;
  }
  h1 + .lead {
    margin-top: 10px;
  }
  .head {
    flex-wrap: nowrap;
    margin-bottom: 8px;
  }
  .more {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 60px;
    padding: 6px 18px;
    border-top: 1px solid var(--line);
    font-weight: 600;
  }
  .more span {
    width: 38px;
    display: grid;
    place-items: center;
    color: var(--accent-text);
  }
  .switch {
    margin-bottom: 16px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  h1 {
    overflow-wrap: anywhere;
  }
  li {
    padding: 0 18px 17px;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  li button {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 66px;
    padding: 10px 0;
  }
  .words {
    flex: 1;
    line-height: 1.32;
    overflow-wrap: anywhere;
  }
  small {
    display: block;
    color: var(--soft);
    font-size: 15px;
  }
  .share {
    color: var(--soft);
    white-space: nowrap;
    font-size: 15px;
  }
  .alone {
    padding: 4px 18px 20px;
    display: grid;
    gap: 14px;
    justify-items: start;
    color: var(--soft);
  }
  @media (max-width: 359px) {
    .share {
      display: none;
    }
  }
</style>
