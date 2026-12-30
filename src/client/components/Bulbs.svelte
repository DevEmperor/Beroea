<script lang="ts">
  import Lightbulb from '@lucide/svelte/icons/lightbulb';

  /** How easy something is to understand: up to three bulbs are lit, also half of one. */
  let { n, size = 21 }: { n: number; size?: number } = $props();
</script>

<span class="bulbs" role="img" aria-label="{n.toLocaleString('de-DE')} von 3" style:--size="{size}px">
  {#each [0, 1, 2] as i (i)}<span style:--lit={Math.min(1, Math.max(0, n - i))}><Lightbulb /><i><Lightbulb /></i></span>{/each}
</span>

<style>
  .bulbs {
    display: inline-flex;
    gap: 2px;
    vertical-align: -4px;
  }
  .bulbs > span {
    position: relative;
    display: block;
    width: var(--size);
    height: var(--size);
    color: var(--field);
  }
  .bulbs :global(svg) {
    display: block;
    width: var(--size);
    height: var(--size);
  }
  i {
    position: absolute;
    inset: 0;
    color: var(--ink);
    clip-path: inset(0 calc(100% * (1 - var(--lit))) 0 0);
  }
  /* The glass of the bulb is filled. */
  i :global(path:first-child) {
    fill: #f2b632;
  }
</style>
