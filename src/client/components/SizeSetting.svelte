<script lang="ts">
  import Minus from '@lucide/svelte/icons/minus';
  import Plus from '@lucide/svelte/icons/plus';
  import { device, setDevice } from '../lib/device.svelte.ts';
  import { sizesHere } from '../lib/size.ts';

  /** How large everything is on this device. */
  let row: HTMLElement;
  let sizes = $state(sizesHere());
  let size = $derived(Math.min(device.size, sizes.at(-1)!));
  let at = $derived(sizes.indexOf(size));

  function turn(by: number) {
    const next = sizes[at + by];
    if (!next) return;
    // The buttons stay under the finger, although the page around them changes.
    const y = row.getBoundingClientRect().top / innerHeight;
    const settle = () => scrollBy({ top: row.getBoundingClientRect().top - y * innerHeight, behavior: 'instant' });
    addEventListener('resize', settle, { once: true });
    setTimeout(() => removeEventListener('resize', settle), 600);
    setDevice({ size: next });
    settle();
  }
</script>

<svelte:window onresize={() => (sizes = sizesHere())} />
<div class="set size" bind:this={row}>
  <span>Größe</span>
  <div role="group" aria-label="Größe">
    <button aria-label="Kleiner" disabled={at <= 0} onclick={() => turn(-1)}><Minus /></button>
    <output class="nb">{size} %</output>
    <button aria-label="Größer" disabled={at >= sizes.length - 1} onclick={() => turn(1)}><Plus /></button>
  </div>
</div>

<style>
  div[role='group'] {
    display: flex;
    align-items: center;
    background: var(--hush);
    border-radius: 14px;
    padding: 4px;
  }
  button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 40px;
    border-radius: 10px;
    background: var(--paper);
    box-shadow: var(--shade);
    transition: scale 0.15s;
  }
  :global([data-theme='dark']) button {
    background: #3a4048;
  }
  button:not([disabled]):active {
    scale: 0.94;
  }
  button[disabled] {
    background: none;
    box-shadow: none;
    color: var(--soft);
    opacity: 0.5;
  }
  button :global(svg) {
    width: 20px;
    height: 20px;
  }
  output {
    min-width: 66px;
    text-align: center;
    font-weight: 600;
  }
</style>
