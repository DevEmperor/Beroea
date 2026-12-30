<script lang="ts">
  import type { PlanDay } from '../../shared/plan.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { list } from '../lib/format.ts';
  import { morph } from '../lib/motion.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { monthName } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Tick from './Tick.svelte';

  /** One reading in a list. `show`: the day of the month, or the month for readings from elsewhere. */
  let { day, show = 'day', onchange }: { day: PlanDay; show?: 'day' | 'month'; onchange?: (on: boolean) => void } = $props();
  let on = $derived(store.done.has(day.id));
  let now = $derived(today().day?.id === day.id);
  let readers = $derived(store.mates.filter((m) => store.matesDone.get(m.id)?.has(day.id)));
  let title: HTMLSpanElement;
</script>

<li class={{ done: on, now }}>
  <Tick
    {on}
    label={day.title}
    change={(v) => {
      store.tick(day.id, v);
      onchange?.(v);
    }}
  />
  <button
    class="row"
    aria-label="{day.title}, {day.d}. {monthName(day.month)}, etwa {day.minutes} Minuten{readers.length ? `, gelesen von ${list(readers.map((m) => m.name))}` : ''}"
    onclick={() => morph(title, () => document.querySelector('#sheet-title'), () => openSheet({ kind: 'day', day: day.id }))}
  >
    {#if show === 'day'}<span class="d">{day.d}</span>{/if}
    <span class="ref" bind:this={title}>
      {#each day.title.split(', ') as part, i (i)}{#if i}{', '}{/if}<span class="nb">{part}</span>{/each}
    </span>
    <span class={['min', show]}>{show === 'month' ? `${day.d}. ${monthName(day.month)}` : `${day.minutes} Min.`}</span>
    {#if show === 'day' && store.mates.length}
      <span class="dots">{#each readers.slice(0, 5) as m (m.id)}<i style:--c={m.color}></i>{/each}</span>
    {/if}
  </button>
  {#if now && show === 'day'}<span class="ribbon"></span>{/if}
</li>

<style>
  li {
    display: flex;
    align-items: center;
    border-top: 1px solid var(--line);
    transition: background-color 0.3s;
  }
  li:first-child {
    border-top: 0;
  }
  .row {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 54px;
    padding: 6px 16px 6px 0;
  }
  .d {
    width: 1.5em;
    text-align: end;
    color: var(--soft);
  }
  .ref {
    font-size: 18.5px;
    line-height: 1.2;
    transition: color 0.3s;
  }
  .min {
    margin-inline-start: auto;
    color: var(--soft);
    white-space: nowrap;
    font-size: 15px;
  }
  .done .ref {
    color: var(--soft);
  }
  .now {
    position: relative;
    background: var(--accent-wash);
  }
  /* The ribbon of the book lies at today's reading. */
  .now:has(.ribbon) .row {
    padding-inline-end: 46px;
  }
  .now .dots {
    width: auto;
  }
  .ribbon {
    position: absolute;
    top: 0;
    right: 17px;
    width: 15px;
    height: 43px;
    background: linear-gradient(90deg, rgb(0 0 0 / 0.2), transparent 32%, rgb(255 255 255 / 0.2) 60%, rgb(0 0 0 / 0.12)), var(--accent-shape);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
    transform-origin: 50% 0;
    pointer-events: none;
    animation: swing 1.5s ease-out;
  }
  @keyframes swing {
    from {
      transform: scaleY(0.4) rotate(0);
    }
    25% {
      transform: scaleY(1.04) rotate(7deg);
    }
    50% {
      transform: rotate(-4deg);
    }
    75% {
      transform: rotate(2deg);
    }
  }
  .now .d {
    color: var(--accent-text);
    font-weight: 700;
  }
  .dots {
    display: flex;
    gap: 3px;
    flex: none;
    width: 47px;
    justify-content: flex-end;
  }
  .dots i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--c);
  }
  @media (max-width: 359px) {
    .min.day {
      display: none;
    }
    .dots {
      margin-inline-start: auto;
    }
  }
  @media (hover: hover) {
    .row:hover .ref {
      color: var(--accent-text);
    }
  }
</style>
