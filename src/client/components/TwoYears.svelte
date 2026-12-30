<script lang="ts">
  import { daysOf } from '../../shared/plan.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { monthName, planStart, planYears } from '../lib/schedule.svelte.ts';

  /**
   * The whole plan at a glance: one field for each of the 24 months, with a bar that fills up with its 15
   * readings. With `pick` the months are buttons,
   * with `numbered` they have no names, because it is not known yet when the plan begins.
   */
  let {
    days,
    start = planStart(),
    color,
    skipped = 0,
    picked,
    pick,
    numbered = false,
  }: { days: Set<number>; start?: number; color?: string; skipped?: number; picked?: number; pick?: (month: number) => void; numbered?: boolean } = $props();

  let now = $derived(numbered ? -1 : today().month + planStart() - start);
  const label = (m: number) => (numbered ? `${m + 1}. Monat` : monthName(m, start));
  let read = $derived(Array.from({ length: 24 }, (_, m) => daysOf(m).filter((d) => days.has(d.id)).length));
</script>

{#snippet field(m: number)}
  <span class="name">{numbered ? m + 1 : monthName(m, start).slice(0, 3)}</span>
  <span class="bar"><i style:--part={read[m] / 15}></i></span>
{/snippet}

<div class="years" style:--shape={color}>
  {#each planYears(start) as y (y.from)}
    {const sum = $derived(read.slice(y.from, y.from + 12).reduce((a, b) => a + b, 0))}
    <section>
      <h3>{numbered ? (y.from ? 'Zweites Jahr' : 'Erstes Jahr') : y.label}{#if sum}<small>{sum === 1 ? 'eine Lesung' : `${sum} Lesungen`}</small>{/if}</h3>
      <div class="months">
        {#each y.months as { id: m } (m)}
          {const looks = $derived(['m', { full: read[m] === 15, now: m === now, out: m < skipped && !read[m] }])}
          {const words = $derived(`${label(m)}, ${read[m]} von 15 Lesungen${m === now ? ', jetzt' : ''}`)}
          {#if pick}
            <button type="button" class={looks} aria-label={words} aria-pressed={picked === m} onclick={() => pick(m)}>{@render field(m)}</button>
          {:else}
            <span class={looks} role="img" aria-label={words}>{@render field(m)}</span>
          {/if}
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .years {
    container-type: inline-size;
    display: grid;
    gap: 18px;
  }
  h3 {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    margin: 0 0 8px;
  }
  small {
    font-size: 15px;
    font-weight: 400;
    color: var(--soft);
    white-space: nowrap;
  }
  .months {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
  }
  .m {
    position: relative;
    display: grid;
    align-content: center;
    gap: 7px;
    height: 50px;
    padding: 0 8px;
    border-radius: 11px;
    background: var(--hush);
    text-align: center;
    transition:
      background-color 0.25s,
      box-shadow 0.25s,
      transform 0.2s var(--out);
  }
  .name {
    font-size: 15px;
    line-height: 1;
    color: var(--soft);
    transition: color 0.25s;
  }
  .bar {
    height: 5px;
    border-radius: 5px;
    background: var(--line);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: 5px;
    background: var(--shape, var(--accent-shape));
    transform: translateX(calc((var(--part) - 1) * 104%));
    transition: transform 0.5s var(--out);
  }
  .now .name {
    color: var(--ink);
    font-weight: 720;
  }
  .full .name {
    color: var(--ink);
  }
  /* Before the month someone joined in: it is not expected of them. */
  .out {
    background: none;
    box-shadow: inset 0 0 0 1px var(--line);
  }
  button:active {
    transform: scale(0.95);
  }
  button[aria-pressed='true'] {
    background: var(--accent-wash);
    box-shadow: inset 0 0 0 2px var(--accent-text);
  }
  button[aria-pressed='true'] .name {
    color: var(--ink);
  }
  @media (hover: hover) {
    button:not([aria-pressed='true']):hover {
      background: var(--line);
    }
  }
  /* The smallest phones: still wide enough for a finger. */
  @container (max-width: 270px) {
    .months {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  /* Wide enough for a whole year in one line. */
  @container (min-width: 640px) {
    .months {
      grid-template-columns: repeat(12, minmax(0, 1fr));
    }
  }
</style>
