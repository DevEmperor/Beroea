<script lang="ts">
  import type { Timeline } from '../lib/library.svelte.ts';
  import LibraryText from './LibraryText.svelte';

  /**
   * A line through history. It runs from top to bottom, so there is room for the words beside it on a phone as
   * well: every point stands at its true place on the line, and a thin line leads from there to its words.
   */
  let { line, items, marks }: Timeline = $props();

  type Point = { a: number; b: number; h: string; x: string; mark: boolean; lane: number };
  let points = $derived.by(() => {
    const spans = items.filter((i) => !i.loose).map((i) => ({ a: i.a, b: i.b, h: i.h, x: i.x, mark: false, lane: 0 }));
    // Two spans at the same time stand side by side.
    spans.sort((p, q) => p.a - q.a || q.b - p.b);
    const ends: number[] = [];
    for (const s of spans) {
      const free = ends.findIndex((e) => e < s.a - 2);
      s.lane = free < 0 ? ends.length : free;
      ends[s.lane] = s.b;
    }
    const all: Point[] = [...spans, ...marks.map((m) => ({ a: m.at, b: m.at, h: m.h, x: m.x, mark: true, lane: 0 }))];
    return all.sort((p, q) => p.a + p.b - (q.a + q.b));
  });
  let loose = $derived(items.filter((i) => i.loose));
  let lanes = $derived(Math.max(1, ...points.map((p) => p.lane + 1)));
  /** Points may lie a little beside the line. */
  let from = $derived(Math.min(0, ...points.map((p) => p.a), ...line.map((l) => l[0])));
  let to = $derived(Math.max(100, ...points.map((p) => p.b), ...line.map((l) => l[1])));

  let list = $state<HTMLOListElement>();
  let height = $state(0);
  let width = $state(0);
  /** Where the words of each point begin. */
  let tops = $state<number[]>([]);
  $effect(() => {
    void width;
    void height;
    if (list) tops = [...list.children].map((li) => (li as HTMLElement).offsetTop + 12);
  });
  const PAD = 12;
  let y = $derived((v: number) => PAD + ((v - from) / (to - from)) * Math.max(0, height - 2 * PAD));
  const RAIL = 14;
  let side = $derived(RAIL + (lanes - 1) * 9);
  const GAP = 46;
</script>

<div class="time" style:--left="{side + GAP}px">
  {#if height}
    <svg width={side + GAP} {height} aria-hidden="true">
      {#each line as [a, b, dashed], i (i)}<path class={['rail', { dashed }]} d="M{RAIL} {y(a)}V{y(b)}" />{/each}
      {#each points as p, i (i)}
        {const x = $derived(p.mark ? RAIL : RAIL + p.lane * 9)}
        {const at = $derived(p.mark ? y(p.a) : (y(p.a) + y(p.b)) / 2)}
        {#if tops[i] !== undefined}<path class="lead" d="M{x + 7} {at}C{side + 22} {at} {side + 16} {tops[i]} {side + GAP - 8} {tops[i]}" />{/if}
      {/each}
      <!-- The marks last: a book may be written in the year of one of them. -->
      {#each [...points].sort((p, q) => Number(p.mark) - Number(q.mark)) as p, i (i)}
        {const x = $derived(RAIL + p.lane * 9)}
        {#if p.mark}<path class="mark" d="M{RAIL - 5} {y(p.a) - 5}l10 10m0 -10l-10 10" />
        {:else if p.b - p.a < 1}<circle class="dot" cx={x} cy={y(p.a)} r="6" />
        {:else}<path class="span" d="M{x} {y(p.a)}V{y(p.b)}" />{/if}
      {/each}
    </svg>
  {/if}
  <ol bind:this={list} bind:clientHeight={height} bind:clientWidth={width}>
    {#each points as p, i (i)}
      <li class={{ mark: p.mark }}>{#if p.h}<b><LibraryText x={p.h} /></b>{/if}<span><LibraryText x={p.x} /></span></li>
    {/each}
  </ol>
</div>
{#each loose as l, i (i)}<p class="loose"><b><LibraryText x={l.h} /></b> <LibraryText x={l.x} /></p>{/each}

<style>
  .time {
    position: relative;
  }
  svg {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
  }
  path,
  circle {
    fill: none;
    stroke-linecap: round;
  }
  .rail {
    stroke: var(--field);
    stroke-width: 2.5;
  }
  .rail.dashed {
    stroke-dasharray: 1 8;
  }
  .lead {
    stroke: var(--field);
    stroke-width: 1;
    opacity: 0.75;
  }
  .span {
    stroke: var(--accent-shape);
    stroke-width: 8;
  }
  .dot {
    fill: var(--accent-shape);
    stroke: var(--paper);
    stroke-width: 2;
  }
  .mark {
    stroke: var(--ink);
    stroke-width: 2.5;
  }
  ol {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    min-height: 250px;
    padding-inline-start: var(--left);
    padding-block: 0;
  }
  li {
    line-height: 1.4;
    white-space: pre-line;
  }
  li b,
  li > span {
    display: block;
  }
  /* Not li::first-letter: Firefox does not look into the block inside. */
  li b::first-letter,
  li > span:first-child::first-letter,
  .loose::first-letter {
    text-transform: uppercase;
  }
  .mark,
  .mark b {
    color: var(--soft);
  }
  .loose {
    margin-top: 16px;
  }
</style>
