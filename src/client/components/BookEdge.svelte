<script lang="ts">
  import { onMount } from 'svelte';
  import { BOOKS, CHAPTERS, dayDate, DAYS } from '../../shared/plan.ts';
  import { chaptersOf, Edge } from '../lib/edge.ts';
  import { painted } from '../lib/device.svelte.ts';
  import { openSheet } from '../lib/router.svelte.ts';

  /** The large page edge on top of every page: this person's way through the Bible. */
  let { days, live = true }: { days: Set<number>; live?: boolean } = $props();

  let canvas: HTMLCanvasElement;
  let box: HTMLDivElement;
  let edge: Edge | undefined;
  let current = $state<number | null>(null);
  let left = $state(0);
  /** Which way the pointer moves: the label leans after it a little. */
  let lean = $state(0);
  let lastX = 0;
  let known: Set<number> | null = null;

  onMount(() => {
    edge = new Edge(canvas);
    known = new Set(days);
    edge.chapters = chaptersOf(days, DAYS);
    edge.enter();
    return () => edge?.destroy();
  });

  $effect(() => {
    const now = days;
    if (!edge || !known) return;
    const fresh = [...now].filter((d) => !known!.has(d));
    known = new Set(now);
    edge.chapters = chaptersOf(now, DAYS);
    // One reading ticked: show where it lies. Many at once came from another device.
    if (fresh.length === 1) edge.add(DAYS[fresh[0]].chapters);
    else edge.paint();
  });
  $effect(() => {
    void painted.n;
    edge?.paint();
  });

  function point(e: PointerEvent) {
    if (!edge) return;
    const r = box.getBoundingClientRect();
    const x = e.clientX - r.left;
    edge.spread(x);
    current = edge.at(x);
    left = x;
    lean = Math.max(-9, Math.min(9, (x - lastX) * 1.2));
    lastX = x;
  }
  function out() {
    edge?.close();
    current = null;
    lean = 0;
  }
  let label = $derived.by(() => {
    if (current === null) return '';
    const c = CHAPTERS[current];
    const day = DAYS[c.day];
    return `${BOOKS[c.book].name} ${c.chapter}, ${days.has(day.id) ? 'gelesen' : `dran am ${dayDate(day)}`}`;
  });
  let width = $state(0);
  let tipWidth = $state(0);
</script>

<!-- The same things can be reached with the keyboard in the plan, so this is a picture for others. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div
  class="edge"
  bind:this={box}
  bind:clientWidth={width}
  role="img"
  aria-label="{chaptersOf(days, DAYS).size} von 1189 Kapiteln der Bibel gelesen"
  onpointermove={live ? point : undefined}
  onpointerdown={live ? point : undefined}
  onpointerleave={out}
  onpointercancel={out}
  onclick={() => {
    if (!live || current === null) return;
    const day = CHAPTERS[current].day;
    out();
    openSheet({ kind: 'day', day });
  }}
>
  <canvas bind:this={canvas}></canvas>
  <span class={['tip', { on: current !== null }]} bind:clientWidth={tipWidth} style:left="{Math.min(width - tipWidth / 2, Math.max(tipWidth / 2, left))}px" style:--lean="{lean}deg" aria-hidden="true">{label}</span>
</div>

<style>
  .edge {
    position: relative;
    height: 46px;
    touch-action: pan-y;
    cursor: crosshair;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .tip {
    position: absolute;
    top: calc(100% + 7px);
    z-index: 5;
    transform: translateX(-50%) rotate(var(--lean)) scale(0.94);
    transform-origin: 50% -10px;
    background: var(--ink);
    color: var(--ground);
    border-radius: 9px;
    padding: 5px 11px;
    font-size: 15px;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition:
      opacity 0.15s,
      transform 0.35s var(--spring);
  }
  .tip.on {
    opacity: 1;
    transform: translateX(-50%) rotate(var(--lean));
  }
</style>
