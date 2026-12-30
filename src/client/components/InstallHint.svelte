<script lang="ts">
  import SquarePlus from '@lucide/svelte/icons/square-plus';
  import { device, setDevice } from '../lib/device.svelte.ts';
  import { askInstall, install, isIos, isPhone, openInstall } from '../lib/push.svelte.ts';

  /**
   * Offers to put Beröa on the home screen, on phones and until it is put away. On Android only when the
   * browser can do it: it is silent when the app is there already.
   */
  let shown = $derived(isPhone() && !install.done && !device.installAway && (isIos() || !!install.event));
</script>

{#if shown}
  <aside>
    <SquarePlus />
    <div>
      <b>Beröa auf den Startbildschirm legen</b>
      <p class="soft">Dann öffnet es sich wie eine App{isIos() ? ', und du kannst Mitteilungen bekommen' : ''}</p>
      <div class="acts">
        <button class="btn tight" onclick={() => (install.event ? askInstall() : openInstall())}>{install.event ? 'Hinzufügen' : 'So geht es'}</button>
        <button class="btn tight plain" onclick={() => setDevice({ installAway: true })}>Nicht jetzt</button>
      </div>
    </div>
  </aside>
{/if}

<style>
  aside {
    display: flex;
    gap: 14px;
    padding: 16px 18px;
    margin-bottom: 16px;
    border-radius: 20px;
    background: var(--accent-wash);
  }
  aside > :global(svg) {
    width: 24px;
    height: 24px;
    color: var(--accent-text);
  }
  .acts {
    margin-top: 12px;
  }
  .plain {
    background: none;
    border-color: transparent;
    color: var(--soft);
  }
</style>
