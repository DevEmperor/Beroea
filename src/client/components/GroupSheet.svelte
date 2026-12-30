<script lang="ts">
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import { tidy } from '../../shared/clean.ts';
  import { api, errorText } from '../lib/api.ts';
  import { closeSheet, openSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Hold from './Hold.svelte';
  import Sheet from './Sheet.svelte';

  let { id }: { id: string } = $props();
  let group = $derived(store.groups.find((g) => g.id === id));
  let owner = $derived(group?.role === 'owner');
  // svelte-ignore state_referenced_locally
  let name = $state(store.groups.find((g) => g.id === id)?.name ?? '');
  $effect(() => {
    if (!group) closeSheet();
  });

  let busy = false;
  async function run(path: string, opts: { method?: string; body?: unknown }, message: string, close = true) {
    if (busy) return;
    busy = true;
    try {
      await api(`groups/${id}${path}`, opts);
      if (close) closeSheet();
      toast(message);
      await store.refresh();
    } catch (e) {
      toast(errorText(e));
    } finally {
      busy = false;
    }
  }
  function rename(e: SubmitEvent) {
    e.preventDefault();
    if (!tidy(name)) return void (name = group?.name ?? '');
    if (tidy(name) !== group?.name) void run('', { method: 'PATCH', body: { name } }, 'Der neue Name ist gespeichert', false);
  }
</script>

{#if group}
  <Sheet title={group.name}>
    {#if owner}
      <form onsubmit={rename}>
        <label class="field"><span>Name der Gruppe</span><input type="text" bind:value={name} maxlength="60" required autocomplete="off" /></label>
        {#if tidy(name) && tidy(name) !== group.name}<button class="btn main tight">Namen speichern</button>{/if}
      </form>
    {:else}
      <p class="soft">Den Namen ändern kann nur, wer die Gruppe verwaltet: {group.members.find((m) => m.role === 'owner')?.name}</p>
    {/if}
    <h3>Einladung</h3>
    <div class="acts">
      <button class="btn" onclick={() => openSheet({ kind: 'invite', group: id })}><UserPlus />Freunde einladen</button>
      {#if owner}<button class="btn" onclick={() => run('/invite', { method: 'POST' }, 'Der neue Einladungslink gilt, der alte nicht mehr', false)}><RefreshCw />Link erneuern</button>{/if}
    </div>
    {#if owner}<p class="hint">Nach dem Erneuern kann mit dem alten Link niemand mehr beitreten</p>{/if}
    <div class="end">
      <Hold done={() => run('/leave', { method: 'POST' }, `Du bist nicht mehr in ${group.name}`)}>Gruppe verlassen</Hold>
      {#if owner && group.members.length > 1}
        <p class="hint">Dann verwaltet sie, wer am längsten dabei ist. Du kannst sie vorher auch jemand anderem übergeben, tippe dafür in der Liste auf den Namen.</p>
        <Hold done={() => run('', { method: 'DELETE' }, `${group.name} ist gelöscht`)}>Gruppe für alle löschen</Hold>
      {/if}
    </div>
  </Sheet>
{/if}

<style>
  form .btn {
    margin-bottom: 14px;
  }
  .end {
    margin-top: 22px;
    padding-top: 22px;
    border-top: 1px solid var(--line);
  }
  .acts + .hint {
    margin-top: 10px;
  }
  .end .hint {
    margin: 10px 0 14px;
  }
</style>
