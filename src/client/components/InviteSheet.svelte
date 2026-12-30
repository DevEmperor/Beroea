<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import Share from '@lucide/svelte/icons/share-2';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import QrCode from './QrCode.svelte';
  import Sheet from './Sheet.svelte';

  let { id }: { id: string } = $props();
  let group = $derived(store.groups.find((g) => g.id === id));
  let link = $derived(group ? `${location.origin}/invite/${group.invite}` : '');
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
    store.note('invited');
    copied = true;
    setTimeout(() => (copied = false), 2200);
  }
  async function share() {
    try {
      await navigator.share({ title: 'Beröa', text: `Liest du mit? In der Gruppe „${group!.name}“ lesen wir die Bibel in zwei Jahren.`, url: link });
      store.note('invited');
    } catch {
      // Put away without choosing anyone.
    }
  }
</script>

{#if group}
  <Sheet title="Freunde einladen">
    {#snippet sub()}{group.name}{/snippet}
    <figure>
      <QrCode text={link} label="QR-Code mit dem Einladungslink" />
      <figcaption class="soft">Mit der Kamera scannen oder den Link öffnen</figcaption>
    </figure>
    <input type="text" readonly value={link} bind:this={input} aria-label="Einladungslink" onfocus={(e) => e.currentTarget.select()} oncopy={() => store.note('invited')} />
    <div class="acts">
      {#if 'share' in navigator}<button class="btn main" onclick={share}><Share />Link verschicken</button>{/if}
      <button class={['btn', { main: !('share' in navigator) }]} onclick={copy}>
        <span class={['swap', { turned: copied }]}><Copy /><Check /></span>{copied ? 'Kopiert' : 'Kopieren'}
      </button>
    </div>
    <p class="hint">Gib die Einladung nur an Leute weiter, die mitlesen sollen</p>
  </Sheet>
{/if}

<style>
  figure {
    display: grid;
    justify-items: center;
    gap: 12px;
    margin: 6px 0 18px;
  }
  figure > :global(svg) {
    width: min(232px, 66vw);
    box-shadow: 0 0 0 1px var(--line);
  }
  figcaption {
    max-width: 320px;
    text-align: center;
    text-wrap: balance;
    line-height: 1.4;
  }
  .acts {
    margin-top: 12px;
  }
  .hint {
    margin-top: 14px;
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
