<script lang="ts">
  import { drawn, picture, type Picture } from '../lib/pictures.svelte.ts';
  import Layers from './Layers.svelte';

  /**
   * The picture of a month in the colour of the page. It fills the box it stands in. `at`: where from left (0)
   * to right (1) the middle of the picture lies, so words can stand beside it.
   */
  let { month, at = 0.5, onshow }: { month: number; at?: number; onshow?: (p: Picture) => void } = $props();

  let w = $state(0);
  let h = $state(0);
  let shown = $state.raw<{ month: number; p: Picture | null; late: boolean } | null>(null);
  $effect.pre(() => {
    const m = month;
    const p = drawn(m);
    if (p) return void (shown = { month: m, p, late: false });
    void picture(m).then((p) => m === month && (shown = { month: m, p, late: true }));
  });
  $effect(() => {
    if (shown?.p) onshow?.(shown.p);
  });

  /** The part that fits the box: all of the height, or all of the width in a very flat box. */
  let view = $derived.by((): [number, number, number, number] => {
    const a = w / h || 1.3;
    if (a >= 3) return [0, 300 - 900 / a, 900, 900 / a];
    const wide = 300 * a;
    return [Math.min(900 - wide, Math.max(0, (shown?.p?.scene.focus ?? 600) - wide * at)), 0, wide, 300];
  });
</script>

<div class="scene" bind:clientWidth={w} bind:clientHeight={h}>
  {#if shown?.p && w && h}
    {#key shown}<div class={['in', { late: shown.late }]}><Layers defs={shown.p.defs} layers={shown.p.layers} {view} /></div>{/key}
  {/if}
</div>

<style>
  .scene {
    position: absolute;
    inset: 0;
    overflow: hidden;
    /* What stands there until the picture is drawn. */
    background: linear-gradient(var(--t1), var(--t3) 62%, var(--t0));
  }
  .in {
    position: absolute;
    inset: 0;
  }
  .late {
    animation: come 0.6s ease-out;
  }
  @keyframes come {
    from {
      opacity: 0;
    }
  }
</style>
