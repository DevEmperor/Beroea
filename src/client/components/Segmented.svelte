<script lang="ts" generics="T extends string | number">
  import { motion } from '../lib/device.svelte.ts';

  /** A few choices side by side. The light slides to the chosen one, its front edge first. */
  let { options, value, change, label }: { options: [T, string][]; value: T; change: (v: T) => void; label: string } = $props();
  let box: HTMLDivElement;
  let pill = $state({ left: 0, right: 0, ready: false });
  let forward = $state(true);
  /** Where it stood before, so the effect does not depend on what it writes. */
  let before = 0;
  let width = $state(0);

  $effect(() => {
    void width;
    const i = options.findIndex((o) => o[0] === value);
    const el = box.children[i + 1] as HTMLElement | undefined;
    if (!el) return;
    const next = { left: el.offsetLeft, right: box.clientWidth - el.offsetLeft - el.offsetWidth, ready: true };
    forward = next.left > before;
    before = next.left;
    pill = next;
    // Many groups are wider than the screen: the chosen one comes into view.
    const around = box.parentElement;
    if (around && around.scrollWidth > around.clientWidth + 1) around.scrollTo({ left: next.left - 40, behavior: motion() ? 'smooth' : 'auto' });
  });
</script>

<div class="seg" role="radiogroup" aria-label={label} bind:this={box} bind:clientWidth={width}>
  <i class={{ ready: pill.ready, forward }} style:left="{pill.left}px" style:right="{pill.right}px"></i>
  {#each options as [v, text] (v)}
    <button role="radio" aria-checked={v === value} onclick={() => change(v)}>{text}</button>
  {/each}
</div>

<style>
  .seg {
    display: inline-flex;
    position: relative;
    max-width: 100%;
    background: var(--hush);
    border-radius: 14px;
    padding: 4px;
  }
  button {
    position: relative;
    min-height: 40px;
    padding: 0 16px;
    border-radius: 10px;
    font-weight: 550;
    white-space: nowrap;
    text-align: center;
    color: var(--soft);
    transition: color 0.25s;
  }
  @media (max-width: 359px) {
    button {
      padding: 0 11px;
    }
  }
  @media (max-width: 319px) {
    button {
      padding: 0 7px;
    }
  }
  button[aria-checked='true'] {
    color: var(--ink);
  }
  i {
    position: absolute;
    top: 4px;
    bottom: 4px;
    border-radius: 10px;
    background: var(--paper);
    box-shadow: var(--shade);
    opacity: 0;
  }
  :global([data-theme='dark']) i {
    background: #3a4048;
  }
  :global(.on-picture) i {
    background: var(--paper);
  }
  i.ready {
    opacity: 1;
    transition:
      left 0.24s var(--out),
      right 0.42s var(--out);
  }
  i.ready.forward {
    transition:
      left 0.42s var(--out),
      right 0.24s var(--out);
  }
</style>
