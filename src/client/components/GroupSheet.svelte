<script lang="ts">
  import { api, errorText } from '../lib/api.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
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

  async function run(path: string, opts: { method?: string; body?: unknown }, message: string, close = true) {
    try {
      await api(`groups/${id}${path}`, opts);
      if (close) closeSheet();
      toast(message);
      await store.refresh();
    } catch (e) {
      toast(errorText(e));
    }
  }
</script>

{#if group}
  <Sheet title={group.name}>
    {#if owner}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          if (name.trim() && name.trim() !== group.name) void run('', { method: 'PATCH', body: { name } }, 'Der neue Name ist gespeichert', false);
        }}
      >
        <label class="field"><span>Name der Gruppe</span><input type="text" bind:value={name} maxlength="60" required autocomplete="off" /></label>
        {#if name.trim() && name.trim() !== group.name}<button class="btn main tight">Namen speichern</button>{/if}
      </form>
      <button class="set" onclick={() => run('/invite', { method: 'POST' }, 'Der alte Einladungslink gilt nicht mehr', false)}>
        <span>Neuen Einladungslink erzeugen<small>Danach kann mit dem alten Link niemand mehr beitreten</small></span>
      </button>
    {:else}
      <p class="soft">Den Namen ändern kann nur, wer die Gruppe verwaltet: {group.members.find((m) => m.role === 'owner')?.name}</p>
    {/if}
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
  }
  .hint {
    margin-bottom: 14px;
  }
</style>
