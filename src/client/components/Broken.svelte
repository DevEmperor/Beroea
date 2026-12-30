<script lang="ts">
  import { session, local, STATE, WATCHWORDS } from '../lib/keep.ts';
  import { route } from '../lib/router.svelte.ts';

  /**
   * Shown in place of a page that could not be drawn. On another page it goes on as usual. `whole`: nothing of
   * the app is left, not even its menu.
   */
  let { reset, whole = false }: { reset: () => void; whole?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  const path = route.path;
  $effect(() => {
    if (route.path !== path) reset();
  });

  function again() {
    // Not the first time in a row: then the reason may be what is kept on this device. The server has it as
    // well, and what has not been sent yet is kept apart from it. Not taken away, only emptied, because other
    // tabs would take that for signing out.
    if (Date.now() - Number(session.get('beroea.brokenAt') ?? 0) < 120_000) {
      local.set(STATE, '{}');
      local.set(WATCHWORDS, null);
    }
    session.set('beroea.brokenAt', String(Date.now()));
    location.reload();
  }
</script>

<div class={['broken', { whole }]} role="alert">
  <h1 tabindex="-1">Das hat nicht geklappt</h1>
  <p>{whole ? 'Beröa' : 'Diese Seite'} lässt sich gerade nicht anzeigen. Meistens hilft es, neu zu laden.</p>
  <button class="btn main" onclick={again}>Neu laden</button>
</div>

<style>
  .broken {
    max-width: 480px;
    padding: 24px 0;
  }
  .whole {
    margin: 0 auto;
    padding: 18vh 22px 40px;
  }
  p {
    margin: 10px 0 22px;
  }
</style>
