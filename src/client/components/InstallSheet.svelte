<script lang="ts">
  import Share from '@lucide/svelte/icons/share';
  import SquarePlus from '@lucide/svelte/icons/square-plus';
  import Ellipsis from '@lucide/svelte/icons/ellipsis-vertical';
  import { install, isIos } from '../lib/push.svelte.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Sheet from './Sheet.svelte';

  async function ask() {
    await install.event?.prompt();
    const choice = await install.event?.userChoice;
    install.event = null;
    if (choice?.outcome === 'accepted') finish();
  }
  function finish() {
    if (store.me && !store.prefs.hints.includes('home')) store.setPrefs({ hints: [...store.prefs.hints, 'home'] });
    closeSheet();
  }
</script>

<Sheet title="Auf den Startbildschirm">
  <p class="soft">Beröa öffnet sich dann wie eine App, ohne die Leiste des Browsers.{isIos() ? ' Mitteilungen gehen auf dem iPhone nur so.' : ''}</p>
  {#if install.event}
    <div class="acts"><button class="btn main wide" onclick={ask}>Jetzt hinzufügen</button></div>
  {:else if isIos()}
    <ol>
      <li><Share /><span>Tippe in Safari unten auf „Teilen“</span></li>
      <li><SquarePlus /><span>Wähle „Zum Home-Bildschirm“ und dann „Hinzufügen“</span></li>
      <li><span class="own"></span><span>Öffne Beröa vom Startbildschirm aus und melde dich dort noch einmal an</span></li>
    </ol>
  {:else}
    <ol>
      <li><Ellipsis /><span>Öffne das Menü deines Browsers</span></li>
      <li><SquarePlus /><span>Wähle „Zum Startbildschirm hinzufügen“ oder „App installieren“</span></li>
    </ol>
  {/if}
  {#if !install.event}<div class="acts"><button class="btn wide" onclick={finish}>Erledigt</button></div>{/if}
</Sheet>

<style>
  ol {
    margin: 14px 0 4px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 56px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  li :global(svg) {
    color: var(--accent-text);
  }
  .own {
    width: 21px;
    height: 21px;
    flex: none;
    background: url('/icon.svg') center / contain no-repeat;
  }
  .acts {
    margin-top: 16px;
  }
</style>
