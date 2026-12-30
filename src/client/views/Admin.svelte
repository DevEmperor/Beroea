<script lang="ts">
  import Search from '@lucide/svelte/icons/search';
  import type { AdminGroup, AdminStats, AdminUser } from '../../shared/types.ts';
  import AdminPerson from '../components/AdminPerson.svelte';
  import AdminQuery from '../components/AdminQuery.svelte';
  import Avatar from '../components/Avatar.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Select from '../components/Select.svelte';
  import { changes, date, size } from '../lib/admin.svelte.ts';
  import { api, errorText } from '../lib/api.ts';
  import { session } from '../lib/keep.ts';
  import { openSheet } from '../lib/router.svelte.ts';

  /** For whoever runs the app: figures, all accounts, all groups, and questions to the database. */
  type Part = 'figures' | 'users' | 'groups' | 'query';
  const PARTS: [Part, string][] = [['figures', 'Überblick'], ['users', 'Konten'], ['groups', 'Gruppen'], ['query', 'Datenbank']];
  type Sort = 'new' | 'read' | 'name';
  const kept = session.get('beroea.admin');
  let part = $state<Part>(PARTS.find(([p]) => p === kept)?.[0] ?? 'figures');
  let sort = $state<Sort>('new');
  let q = $state('');

  let stats = $state.raw<AdminStats | null>(null);
  let users = $state.raw<AdminUser[] | null>(null);
  let more = $state(false);
  let groups = $state.raw<AdminGroup[] | null>(null);
  let failed = $state('');

  /** An answer that was overtaken by a later question is thrown away. */
  let asked = 0;
  async function load(what: Part, find: string, by: Sort) {
    const mine = ++asked;
    failed = '';
    try {
      if (what === 'figures') {
        const r = await api<AdminStats>('admin/stats');
        if (mine === asked) stats = r;
      } else if (what === 'users') {
        const r = await api<{ users: AdminUser[]; more: boolean }>(`admin/users?sort=${by}&q=${encodeURIComponent(find)}`);
        if (mine === asked) ({ users, more } = r);
      } else if (what === 'groups') {
        const r = await api<{ groups: AdminGroup[] }>(`admin/groups?q=${encodeURIComponent(find)}`);
        if (mine === asked) groups = r.groups;
      }
    } catch (e) {
      if (mine === asked) failed = errorText(e);
    }
  }
  async function next() {
    try {
      const r = await api<{ users: AdminUser[]; more: boolean }>(`admin/users?sort=${sort}&q=${encodeURIComponent(q)}&from=${users!.length}`);
      users = [...users!, ...r.users.filter((u) => !users!.some((x) => x.id === u.id))];
      more = r.more;
    } catch (e) {
      failed = errorText(e);
    }
  }
  $effect(() => {
    void changes.n;
    const [what, find, by] = [part, q, sort];
    // While someone is typing it waits for the end of the word.
    const timer = setTimeout(() => void load(what, find, by), find ? 220 : 0);
    return () => clearTimeout(timer);
  });
  function show(p: Part) {
    part = p;
    q = '';
    session.set('beroea.admin', p);
  }

  const share = (n: number, of: number) => `${n} von ${of}`;
  let figures = $derived.by((): [string, [string, string | number][]][] => {
    const s = stats;
    if (!s) return [];
    return [
      ['Konten', [
        ['Angemeldete Leute', s.users],
        ['E-Mail-Adresse bestätigt', share(s.verified, s.users)],
        ['Neu in den letzten 7 Tagen', s.newWeek],
        ['Neu in den letzten 30 Tagen', s.newMonth],
        ['Melden sich nur mit Code an', s.withoutPassword],
        ['Mit eigenem Bild', s.pictures],
        ...(s.libraryName ? [[`${s.libraryName} freigeschaltet`, s.library] as [string, number]] : []),
      ]],
      ['Lesen', [
        ['Haben schon etwas gelesen', share(s.everRead, s.users)],
        ['In den letzten 7 Tagen gelesen', s.readWeek],
        ['In den letzten 30 Tagen gelesen', s.readMonth],
        ['Abgehakte Lesungen', s.ticks.toLocaleString('de-DE')],
        ['Gelöste Quiz', s.quizzes.toLocaleString('de-DE')],
        ['Selbst ausgesuchte Bücher', s.ownBooks],
      ]],
      ['Gruppen und Geräte', [
        ['Gruppen', s.groups],
        ['Leute in einer Gruppe', share(s.grouped, s.users)],
        ['Angemeldete Geräte', s.sessions],
        ['Geräte mit Mitteilungen', s.pushDevices],
        ['Mit täglicher Erinnerung', s.reminded],
      ]],
      ['Betrieb', [
        ['E-Mails in diesem Monat', `${s.emails} von ${s.emailLimit.toLocaleString('de-DE')}`],
        ['Größe der Datenbank', size(s.bytes)],
        ['Version', __APP_VERSION__],
      ]],
    ];
  });
</script>

<div class="head"><h1 tabindex="-1">Verwaltung</h1></div>
<div class="parts"><Segmented label="Bereich" options={PARTS} value={part} change={show} /></div>

{#if part === 'users' || part === 'groups'}
  <div class="find">
    <label class="search"><Search /><input type="search" bind:value={q} placeholder={part === 'users' ? 'Name oder E-Mail-Adresse' : 'Name der Gruppe'} aria-label={part === 'users' ? 'Konten durchsuchen' : 'Gruppen durchsuchen'} autocomplete="off" spellcheck="false" /></label>
    {#if part === 'users'}
      <Select label="Reihenfolge" options={[{ value: 'new', label: 'Neueste zuerst' }, { value: 'read', label: 'Zuletzt gelesen' }, { value: 'name', label: 'Nach Namen' }]} value={sort} change={(v) => (sort = v as Sort)} />
    {/if}
  </div>
{/if}
{#if failed}<p class="wrong" role="alert">{failed}</p>{/if}

{#if part === 'figures' && stats}
  {#if stats.reading.length}
    <section class="card">
      <header><h2>Liest gerade</h2></header>
      <ul>
        {#each stats.reading as r (r.id)}
          <li><button class="set" onclick={() => openSheet({ kind: 'admin-user', user: r.id })}><span class="who"><Avatar name={r.name} color={r.color} picture={r.picture} live size={38} /><b>{r.name}</b></span><span class="soft">{r.label}</span></button></li>
        {/each}
      </ul>
    </section>
  {/if}
  <div class="figures">
    {#each figures as [title, lines] (title)}
      <section class="card">
        <header><h2>{title}</h2></header>
        <dl>{#each lines as [what, n] (what)}<div><dt>{what}</dt><dd class="nb">{n}</dd></div>{/each}</dl>
      </section>
    {/each}
  </div>
  <section class="card">
    <header><h2>Neu dabei</h2></header>
    <ul>{#each stats.newest as u (u.id)}<AdminPerson user={u} note={`seit ${date(u.created)}`} />{/each}</ul>
  </section>
{:else if part === 'users' && users}
  <section class="card">
    {#if users.length}
      <ul>{#each users as u (u.id)}<AdminPerson user={u} />{/each}</ul>
      {#if more}<button class="fold" onclick={next}>Weitere Konten zeigen</button>{/if}
    {:else}<p class="none">Dazu gibt es kein Konto</p>{/if}
  </section>
{:else if part === 'groups' && groups}
  <section class="card">
    {#if groups.length}
      <ul>
        {#each groups as g (g.id)}
          <li><button class="set" onclick={() => openSheet({ kind: 'admin-group', group: g.id })}><span><b>{g.name}</b><small>{g.owner ? `Verwaltet von ${g.owner}` : 'Ohne Leitung'}, seit {date(g.created)}</small></span><span class="soft nb">{g.members === 1 ? 'eine Person' : `${g.members} Leute`}</span></button></li>
        {/each}
      </ul>
    {:else}<p class="none">{q ? 'Dazu gibt es keine Gruppe' : 'Es gibt noch keine Gruppe'}</p>{/if}
  </section>
{:else if part === 'query'}
  <AdminQuery />
{:else if !failed}
  <div class="ghost" aria-hidden="true"></div>
{/if}

<style>
  .parts {
    margin: 0 -16px 16px;
    padding-inline: 16px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .parts :global(.seg) {
    max-width: none;
  }
  /* All four next to each other on a phone. */
  @media (max-width: 460px) {
    .parts :global(.seg button) {
      padding-inline: 11px;
    }
  }
  @media (max-width: 379px) {
    .parts :global(.seg button) {
      padding-inline: 3px;
      font-size: 14px;
    }
  }
  .find {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 14px;
  }
  .search {
    position: relative;
    flex: 1 1 240px;
  }
  .search :global(svg) {
    position: absolute;
    left: 14px;
    top: 14.5px;
    color: var(--soft);
    pointer-events: none;
  }
  .search input {
    padding-inline-start: 46px;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  li .set {
    border-top: 0;
  }
  .who {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  /* As many columns as there is room for, each as long as what it holds. */
  .figures {
    columns: 340px;
    column-gap: 20px;
  }
  .figures {
    margin-bottom: 16px;
  }
  /* The space above, because at the top of a column it is left out. */
  .figures .card {
    break-inside: avoid;
    margin: 16px 0 0;
  }
  .figures .card:first-child {
    margin-top: 0;
  }
  dl {
    padding-bottom: 6px;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 18px;
    border-top: 1px solid var(--line);
  }
  dl div:first-child {
    border-top: 0;
  }
  dd {
    flex: none;
    font-weight: 620;
  }
  .none {
    padding: 20px 18px;
    color: var(--soft);
  }
  .fold {
    width: 100%;
    min-height: 54px;
    border-top: 1px solid var(--line);
    text-align: center;
    font-weight: 600;
  }
  .ghost {
    height: 320px;
    border-radius: 20px;
  }
  @media (min-width: 900px) {
    .parts {
      margin-inline: 0;
      padding-inline: 0;
    }
  }
</style>
