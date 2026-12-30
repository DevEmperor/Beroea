<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Plus from '@lucide/svelte/icons/plus';
  import { onColor, SWATCHES } from '../../shared/color.ts';
  import { openSheet } from '../lib/router.svelte.ts';

  let { value, change }: { value: string; change: (hex: string) => void } = $props();
  let known = $derived(SWATCHES.find((s) => s[0] === value));
</script>

<div class="row" role="radiogroup" aria-label="Farbe">
  {#each SWATCHES as [hex, name] (hex)}
    <button type="button" role="radio" aria-checked={value === hex} aria-label={name} title={name} style:--c={hex} onclick={() => change(hex)}><Check /></button>
  {/each}
  <button type="button" role="radio" aria-checked={!known} aria-label="Eigene Farbe" title="Eigene Farbe" style:--c={known ? 'transparent' : value} style:--on={known ? undefined : onColor(value)} class={known ? 'add' : 'own'} onclick={() => openSheet({ kind: 'color' })}>
    {#if known}<Plus />{:else}<Check />{/if}
  </button>
</div>
<p class="soft">{known ? known[1] : 'Eigene Farbe'}</p>

<style>
  .row {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 44px));
    gap: 10px 12px;
  }
  button {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 13px;
    background: var(--c);
    color: var(--on, #fff);
    display: grid;
    place-items: center;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    transition: transform 0.25s var(--spring);
  }
  button:active {
    transform: scale(0.9);
  }
  button :global(svg) {
    opacity: 0;
    transform: scale(0.5);
    transition:
      opacity 0.2s,
      transform 0.35s var(--pop);
  }
  button[aria-checked='true'] :global(svg) {
    opacity: 1;
    transform: none;
  }
  .add {
    border: 1.5px dashed var(--field);
    color: var(--soft);
  }
  .add :global(svg) {
    opacity: 1;
    transform: none;
  }
  button:focus-visible {
    border-radius: 13px;
  }
  p {
    margin-top: 8px;
  }
</style>
