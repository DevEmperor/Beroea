<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import { tidy } from '../../shared/clean.ts';
  import { DAYS } from '../../shared/plan.ts';
  import type { AdminGroup, AdminUserDetail } from '../../shared/types.ts';
  import { changed, changes, date, deviceName, moment } from '../lib/admin.svelte.ts';
  import { api, errorText } from '../lib/api.ts';
  import { readsWith } from '../lib/bible.ts';
  import { clock } from '../lib/clock.svelte.ts';
  import { list, when } from '../lib/format.ts';
  import { closeSheet, openSheet } from '../lib/router.svelte.ts';
  import { monthLabel } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Avatar from './Avatar.svelte';
  import CopyField from './CopyField.svelte';
  import Hold from './Hold.svelte';
  import Select from './Select.svelte';
  import Sheet from './Sheet.svelte';
  import Switch from './Switch.svelte';
  import TwoYears from './TwoYears.svelte';

  /** Everything about one account, for whoever runs the app. */
  let { id }: { id: string } = $props();
  let u = $state.raw<AdminUserDetail | null>(null);
  let groups = $state.raw<AdminGroup[]>([]);
  let failed = $state('');
  let name = $state('');
  let email = $state('');
  let link = $state('');
  let self = $derived(id === store.me?.id);

  $effect(() => {
    void changes.n;
    void Promise.all([api<AdminUserDetail>(`admin/users/${id}`), api<{ groups: AdminGroup[] }>('admin/groups')]).then(
      ([user, all]) => {
        // What is being typed stays.
        if (!u || name === u.name) name = user.name;
        if (!u || email === u.email) email = user.email;
        u = user;
        groups = all.groups;
      },
      (e) => (failed = errorText(e)),
    );
  });

  let busy = $state(false);
  async function run(path: string, opts: { method?: string; body?: unknown }, message: string, close = false) {
    if (busy) return;
    busy = true;
    try {
      await api(`admin/${path}`, opts);
      if (close) closeSheet();
      changed();
      toast(message);
      if (self) await store.refresh();
    } catch (e) {
      toast(errorText(e));
    } finally {
      busy = false;
    }
  }
  const set = (body: Record<string, unknown>, message: string) => run(`users/${id}`, { method: 'PATCH', body }, message);
  function save(e: SubmitEvent) {
    e.preventDefault();
    const body = { ...(tidy(name) && tidy(name) !== u!.name ? { name } : {}), ...(email.trim() !== u!.email ? { email } : {}) };
    if (Object.keys(body).length) void set(body, 'Gespeichert');
  }
  async function makeLink() {
    try {
      link = (await api<{ link: string }>(`admin/users/${id}/link`, { method: 'POST' })).link;
    } catch (e) {
      toast(errorText(e));
    }
  }

  let facts = $derived.by((): [string, string][] => {
    if (!u) return [];
    const n = u.notify;
    const told = [n.start && 'wer anfängt', n.done && 'wer fertig ist'].filter((x) => typeof x === 'string');
    return [
      ['Konto seit', moment(u.created)],
      ['Zustimmung gegeben', moment(u.consent)],
      ['Zuletzt angemeldet', u.signedIn ? when(u.signedIn, clock.real) : 'noch nie'],
      ['Meldet sich an mit', u.password ? 'Passwort oder Code' : 'Code per E-Mail'],
      ...(u.pendingEmail ? [['Neue Adresse, noch nicht bestätigt', u.pendingEmail] as [string, string]] : []),
      ['Liest mit', readsWith(u.prefs)],
      ['Mitteilungen', u.pushDevices ? (told.length ? list(told) : 'keine über andere') : 'auf keinem Gerät'],
      ['Tägliche Erinnerung', n.remind ? `um ${n.remindAt} Uhr` : 'aus'],
      ['Zeitzone', n.tz],
      ['Zeigt der Gruppe den Fortschritt', u.share ? 'ja' : 'nein'],
      ['Liest still', u.quiet ? 'ja' : 'nein'],
      ['E-Mails an diese Adresse heute', String(u.emailsToday)],
      ['Kennung', u.id],
    ];
  });
  let progress = $derived.by((): [string, string][] => {
    if (!u) return [];
    return [
      ['Plan beginnt im', monthLabel(u.start)],
      ['Lesungen', `${u.days} von 360`],
      ['Kapitel', `${u.read.reduce((n, d) => n + (DAYS[d]?.chapters.length ?? 0), 0)} von 1189`],
      ['Zuletzt gelesen', u.last ? when(u.last, clock.real) : 'noch nie'],
      ...(u.quiz[1] ? [['Quiz', `${u.quiz[0]} von ${u.quiz[1]} richtig`] as [string, string]] : []),
    ];
  });
  let others = $derived(groups.filter((g) => !u?.inGroups.some((x) => x.id === g.id)));
</script>

{#snippet facts_(lines: [string, string][])}
  <dl>{#each lines as [what, value] (what)}<div><dt>{what}</dt><dd>{value}</dd></div>{/each}</dl>
{/snippet}

<Sheet title={u?.name ?? 'Konto'}>
  {#snippet lead()}{#if u}<span class="face"><Avatar name={u.name} color={u.color} picture={u.picture} size={64} /></span>{/if}{/snippet}
  {#snippet sub()}<span class="mail">{u?.email ?? ''}</span>{/snippet}
  {#if failed}<p class="wrong" role="alert">{failed}</p>
  {:else if !u}<div class="ghost" aria-hidden="true"></div>
  {:else}
    {#if u.libraryName}
      <Switch on={u.library === 1} change={(v) => set({ library: v ? 1 : 0 }, v ? `${u!.name} hat jetzt das ${u!.libraryName}` : `${u!.name} hat das ${u!.libraryName} nicht mehr`)} hint="Wer es nicht hat, erfährt auch nicht, dass es das gibt">{u.libraryName}</Switch>
    {/if}
    <h3>Lesen</h3>
    {@render facts_(progress)}
    <div class="way"><TwoYears days={new Set(u.read)} start={u.start} color={u.color} skipped={u.startMonth} /></div>
    {#if u.lastTicks.length}
      <h3>Zuletzt abgehakt</h3>
      <dl>{#each u.lastTicks as [day, at] (day)}<div><dt>{DAYS[day]?.title}</dt><dd>{moment(at)}</dd></div>{/each}</dl>
    {/if}
    {#if u.own.length}
      <h3>Selbst ausgesucht</h3>
      <dl>{#each u.own as o, i (i)}<div><dt>{o.title}</dt><dd>{o.read} von {o.total}</dd></div>{/each}</dl>
    {/if}

    <h3>Konto</h3>
    {@render facts_(facts)}
    <form onsubmit={save}>
      <label class="field"><span>Name</span><input type="text" bind:value={name} maxlength="40" required autocomplete="off" /></label>
      {#if !self}<label class="field"><span>E-Mail-Adresse</span><input type="email" bind:value={email} maxlength="254" required autocomplete="off" /></label>{/if}
      {#if tidy(name) !== u.name || email.trim() !== u.email}<button class="btn main tight" disabled={busy}>Speichern</button>{/if}
    </form>
    {#if !self}
      <Switch on={u.verified === 1} change={(v) => set({ verified: v ? 1 : 0 }, v ? 'Die Adresse gilt als bestätigt' : 'Die Adresse gilt als nicht bestätigt')}>E-Mail-Adresse bestätigt</Switch>
    {/if}

    <h3>Gruppen</h3>
    <ul>
      {#each u.inGroups as g (g.id)}
        <li>
          <button class="set" onclick={() => openSheet({ kind: 'admin-group', group: g.id })}><span>{g.name}<small>{g.role === 'owner' ? 'Verwaltet sie' : 'Dabei'} seit {date(g.joined)}, {g.members === 1 ? 'allein' : `${g.members} Leute`}</small></span></button>
          <button class="icon" aria-label="Aus {g.name} nehmen" onclick={() => run(`groups/${g.id}/members/${id}`, { method: 'DELETE' }, `${u!.name} ist nicht mehr in ${g.name}`)}><X /></button>
        </li>
      {:else}<li><p class="soft none">In keiner Gruppe</p></li>{/each}
    </ul>
    {#if others.length}
      <div class="add">
        <Select
          label="In eine Gruppe aufnehmen"
          options={[{ value: '', label: 'In eine Gruppe aufnehmen' }, ...others.map((g) => ({ value: g.id, label: g.name }))]}
          value=""
          change={(g) => g && run(`groups/${g}/members/${id}`, { method: 'PUT' }, `${u!.name} ist jetzt in ${others.find((x) => x.id === g)?.name}`)}
        />
      </div>
    {/if}

    <h3>Angemeldete Geräte</h3>
    {#if u.sessions.length}
      <dl>{#each u.sessions as s, i (i)}<div><dt>{deviceName(s.agent)}</dt><dd>seit {date(s.created)}</dd></div>{/each}</dl>
    {:else}<p class="soft">Nirgends angemeldet</p>{/if}

    <div class="end">
      <button class="btn wide" onclick={makeLink}>Link für ein neues Passwort</button>
      {#if link}
        <div class="made"><CopyField text={link} label="Link für ein neues Passwort" /></div>
        <p class="hint">Gilt einen Tag und nur einmal. Wer den Link hat, kommt in dieses Konto, gib ihn also nur an {u.name} weiter.</p>
      {/if}
      {#if u.picture}<Hold done={() => run(`users/${id}/picture`, { method: 'DELETE' }, 'Das Bild ist entfernt')}>Bild entfernen</Hold>{/if}
      <Hold done={() => run(`users/${id}/sessions`, { method: 'DELETE' }, `${u!.name} ist überall abgemeldet`)}>Überall abmelden</Hold>
      {#if !self}<Hold done={() => run(`users/${id}`, { method: 'DELETE' }, `Das Konto von ${u!.name} ist gelöscht`, true)}>Konto löschen</Hold>{/if}
    </div>
  {/if}
</Sheet>

<style>
  .face {
    padding: 4px 4px 4px 0;
  }
  .mail,
  dd {
    overflow-wrap: anywhere;
  }
  .ghost {
    height: 380px;
  }
  .way {
    margin-top: 12px;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 9px 0;
    border-top: 1px solid var(--line);
  }
  dl div:first-child {
    border-top: 0;
  }
  dt {
    flex: 0 1 auto;
  }
  dd {
    flex: 0 1 auto;
    font-weight: 600;
    text-align: end;
  }
  form {
    margin-top: 16px;
  }
  form .btn {
    margin-bottom: 14px;
  }
  li {
    display: flex;
    align-items: center;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  li .set {
    flex: 1;
    border-top: 0;
  }
  li .icon {
    margin-inline-end: -10px;
  }
  .none {
    padding-bottom: 6px;
  }
  .add {
    margin-top: 6px;
  }
  .end {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid var(--line);
  }
  .end > .btn {
    margin-bottom: 10px;
  }
  .made + .hint {
    margin: 10px 0 18px;
  }
</style>
