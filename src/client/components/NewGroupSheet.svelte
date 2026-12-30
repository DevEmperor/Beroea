<script lang="ts">
  import { tidy } from '../../shared/clean.ts';
  import { api, errorText } from '../lib/api.ts';
  import { session } from '../lib/keep.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Sheet from './Sheet.svelte';

  let name = $state('');
  let wrong = $state('');
  let busy = $state(false);
  async function create(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (!tidy(name)) return void (wrong = 'Schreib einen Namen für die Gruppe');
    busy = true;
    wrong = '';
    try {
      const r = await api<{ group: string }>('groups', { body: { name } });
      session.set('beroea.group', r.group);
      await store.refresh();
      openSheet({ kind: 'invite', group: r.group });
    } catch (x) {
      wrong = errorText(x);
      busy = false;
    }
  }
</script>

<Sheet title="Gruppe anlegen">
  <form onsubmit={create}>
    <label class="field"><span>Name der Gruppe</span><input type="text" bind:value={name} maxlength="60" placeholder="Zum Beispiel Hauskreis Mitte" required autocomplete="off" /></label>
    <p class="wrong" role="alert">{wrong}</p>
    <button class="btn main wide" disabled={busy}>Gruppe anlegen</button>
  </form>
</Sheet>
