<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Plus from '@lucide/svelte/icons/plus';
  import { onColor, SWATCHES } from '../lib/color.ts';

  let { value, change }: { value: string; change: (hex: string) => void } = $props();
  let known = $derived(SWATCHES.find((s) => s[0] === value));
</script>

<div class="row" role="radiogroup" aria-label="Farbe">
  {#each SWATCHES as [hex, name] (hex)}
    <button type="button" role="radio" aria-checked={value === hex} aria-label={name} title={name} style:--c={hex} onclick={() => change(hex)}><Check /></button>
  {/each}
  <label style:--c={known ? 'transparent' : value} style:--on={known ? 'inherit' : onColor(value)} class={{ own: !known }} title="Eigene Farbe">
    {#if known}<Plus />{:else}<Check />{/if}
    <input type="color" value={value} aria-label="Eigene Farbe" onchange={(e) => change(e.currentTarget.value)} />
  </label>
</div>
<p class="soft">{known ? known[1] : 'Eigene Farbe'}</p>

<style>
  .row {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 44px));
    gap: 10px 12px;
  }
  button,
  label {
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
  label:not(.own) {
    border: 1.5px dashed var(--field);
    color: var(--soft);
  }
  label:focus-within {
    outline: 2.5px solid var(--accent-text);
    outline-offset: 2px;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  p {
    margin-top: 8px;
  }
</style>
