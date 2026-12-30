<script lang="ts">
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import { tidy } from '../../shared/clean.ts';
  import type { AdminGroupDetail, AdminUser } from '../../shared/types.ts';
  import { changed, changes, date } from '../lib/admin.svelte.ts';
  import { api, errorText } from '../lib/api.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import AdminPerson from './AdminPerson.svelte';
  import CopyField from './CopyField.svelte';
  import Hold from './Hold.svelte';
  import Select from './Select.svelte';
  import Sheet from './Sheet.svelte';

  /** Everything about one group, for whoever runs the app. */
  let { id }: { id: string } = $props();
  let g = $state.raw<AdminGroupDetail | null>(null);
  let users = $state.raw<AdminUser[]>([]);
  let failed = $state('');
  let name = $state('');

  $effect(() => {
    void changes.n;
    void Promise.all([api<AdminGroupDetail>(`admin/groups/${id}`), api<{ users: AdminUser[] }>('admin/users?sort=name')]).then(
      ([group, all]) => {
        if (!g || name === g.name) name = group.name;
        g = group;
        users = all.users;
      },
      (e) => (failed = errorText(e)),
    );
  });

  let busy = $state(false);
  async function run(path: string, opts: { method?: string; body?: unknown }, message: string, close = false) {
    if (busy) return;
    busy = true;
    const mine = store.groups.some((x) => x.id === id);
    try {
      await api(`admin/groups/${id}${path}`, opts);
      if (close) closeSheet();
      changed();
      toast(message);
      if (mine) await store.refresh();
    } catch (e) {
      toast(errorText(e));
    } finally {
      busy = false;
    }
  }
  function rename(e: SubmitEvent) {
    e.preventDefault();
    if (tidy(name) && tidy(name) !== g?.name) void run('', { method: 'PATCH', body: { name } }, 'Der neue Name ist gespeichert');
  }
  let owner = $derived(g?.members.find((m) => m.role === 'owner'));
  let missing = $derived(users.filter((u) => !g?.members.some((m) => m.id === u.id)));
</script>

<Sheet title={g?.name ?? 'Gruppe'}>
  {#snippet sub()}{g ? `Seit ${date(g.created)}` : ''}{/snippet}
  {#if failed}<p class="wrong" role="alert">{failed}</p>
  {:else if !g}<div class="ghost" aria-hidden="true"></div>
  {:else}
    <form onsubmit={rename}>
      <label class="field"><span>Name der Gruppe</span><input type="text" bind:value={name} maxlength="60" required autocomplete="off" /></label>
      {#if tidy(name) && tidy(name) !== g.name}<button class="btn main tight" disabled={busy}>Namen speichern</button>{/if}
    </form>
    <h3>{g.members.length === 1 ? 'Eine Person' : `${g.members.length} Leute`}</h3>
    <ul>{#each g.members as m (m.id)}<AdminPerson user={m} note={m.role === 'owner' ? 'verwaltet sie' : undefined} />{/each}</ul>
    {#if missing.length}
      <div class="line">
        <Select
          label="Jemanden aufnehmen"
          options={[{ value: '', label: 'Jemanden aufnehmen' }, ...missing.map((u) => ({ value: u.id, label: u.name }))]}
          value=""
          change={(u) => u && run(`/members/${u}`, { method: 'PUT' }, `${missing.find((x) => x.id === u)?.name} ist jetzt dabei`)}
        />
      </div>
    {/if}
    {#if g.members.length > 1}
      <div class="set choose"><span>Verwaltet von</span>
        <Select label="Verwaltet von" options={g.members.map((m) => ({ value: m.id, label: m.name }))} value={owner?.id ?? ''} change={(u) => u !== owner?.id && run(`/members/${u}`, { method: 'POST' }, `${g!.members.find((m) => m.id === u)?.name} verwaltet jetzt die Gruppe`)} /></div>
    {/if}
    <h3>Einladung</h3>
    <CopyField text={`${location.origin}/invite/${g.invite}`} label="Einladungslink" />
    <div class="line"><button class="btn tight" onclick={() => run('/invite', { method: 'POST' }, 'Der neue Einladungslink gilt, der alte nicht mehr')}><RefreshCw />Link erneuern</button></div>
    <div class="end"><Hold done={() => run('', { method: 'DELETE' }, `${g!.name} ist gelöscht`, true)}>Gruppe für alle löschen</Hold></div>
  {/if}
</Sheet>

<style>
  form .btn {
    margin-bottom: 14px;
  }
  .ghost {
    height: 320px;
  }
  ul {
    margin-inline: -18px;
  }
  .line {
    margin-top: 10px;
  }
  .set {
    margin-top: 10px;
  }
  .end {
    margin-top: 22px;
    padding-top: 22px;
    border-top: 1px solid var(--line);
  }
</style>
