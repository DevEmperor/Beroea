<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import Share from '@lucide/svelte/icons/share-2';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Sheet from './Sheet.svelte';

  let { id }: { id: string } = $props();
  let group = $derived(store.groups.find((g) => g.id === id));
  let link = $derived(group ? `${location.origin}/einladung/${group.invite}` : '');
  let copied = $state(false);
  let input = $state<HTMLInputElement>();
  $effect(() => {
    if (!group) closeSheet();
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      input?.select();
      document.execCommand('copy');
    }
    copied = true;
    setTimeout(() => (copied = false), 2200);
  }
  async function share() {
    try {
      await navigator.share({ title: 'Beröa', text: `Liest du mit? In der Gruppe „${group!.name}“ lesen wir die Bibel in zwei Jahren.`, url: link });
    } catch {
      // Put away without choosing anyone.
    }
  }
</script>

{#if group}
  <Sheet title="Freunde einladen">
    {#snippet sub()}{group.name}{/snippet}
    <p class="what">Wer diesen Link öffnet, legt ein Konto an und ist dann in der Gruppe. Gib ihn nur an Leute weiter, die mitlesen sollen.</p>
    <input type="text" readonly value={link} bind:this={input} aria-label="Einladungslink" onfocus={(e) => e.currentTarget.select()} />
    <div class="acts">
      {#if 'share' in navigator}<button class="btn main" onclick={share}><Share />Link verschicken</button>{/if}
      <button class={['btn', { main: !('share' in navigator) }]} onclick={copy}>
        <span class={['swap', { turned: copied }]}><Copy /><Check /></span>{copied ? 'Kopiert' : 'Kopieren'}
      </button>
    </div>
  </Sheet>
{/if}

<style>
  .what {
    margin: 4px 0 16px;
    color: var(--soft);
  }
  .acts {
    margin-top: 14px;
  }
  .acts .main {
    flex: 1;
  }
  .swap {
    display: grid;
  }
  .swap > :global(svg) {
    grid-area: 1 / 1;
    transition:
      opacity 0.2s,
      transform 0.3s var(--out),
      filter 0.2s;
  }
  .swap > :global(svg:last-child),
  .swap.turned > :global(svg:first-child) {
    opacity: 0;
    transform: scale(0.6);
    filter: blur(4px);
  }
  .swap.turned > :global(svg:last-child) {
    opacity: 1;
    transform: none;
    filter: none;
  }
</style>
