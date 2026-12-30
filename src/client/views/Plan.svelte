<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Printer from '@lucide/svelte/icons/printer';
  import Search from '@lucide/svelte/icons/search';
  import X from '@lucide/svelte/icons/x';
  import { daysOf, MONTH_NAMES, MONTHS, WPM, type PlanMonth } from '../../shared/plan.ts';
  import Count from '../components/Count.svelte';
  import DayRow from '../components/DayRow.svelte';
  import Segmented from '../components/Segmented.svelte';
  import { today } from '../lib/clock.svelte.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { findReadings } from '../lib/search.ts';
  import { store } from '../lib/store.svelte.ts';

  let t = $derived(today());
  let here = Math.min(23, Math.max(0, today().month));
  let year = $state(MONTHS[here].year);
  let opened = $state<number | null>(here);
  let onlyOpen = $state(false);
  let searching = $state(false);
  let query = $state('');
  let input = $state<HTMLInputElement>();

  let months = $derived(MONTHS.filter((m) => m.year === year && (!onlyOpen || (m.id <= Math.max(0, t.month) && m.id >= store.prefs.startMonth && daysOf(m.id).some((d) => !store.done.has(d.id))))));
  // Two columns that do not shift when a month opens.
  let halves = $derived([months.filter((_, i) => i < Math.ceil(months.length / 2)), months.filter((_, i) => i >= Math.ceil(months.length / 2))]);
  let hits = $derived(query.trim() ? findReadings(query) : null);

  function toggleSearch() {
    searching = !searching;
    if (searching) setTimeout(() => input?.focus(), 30);
    else query = '';
  }
  const average = (m: PlanMonth) => Math.round(daysOf(m.id).reduce((n, d) => n + d.words, 0) / WPM / 15);
</script>

{#snippet monthCard(m: PlanMonth)}
  {const days = $derived(daysOf(m.id))}
  {const read = $derived(days.filter((d) => store.done.has(d.id)).length)}
  {const open = $derived(opened === m.id || onlyOpen)}
  <section class={['month', { open }]}>
    <button class="title" aria-expanded={open} disabled={onlyOpen} onclick={() => (opened = open ? null : m.id)}>
      <h2>{MONTH_NAMES[m.m - 1]}</h2>
      <span class="cnt">{#if read}<Count value={read} /> von 15{:else}etwa {average(m)} Min. am Tag{/if}</span>
      <span class="chev"><ChevronDown /></span>
      <span class="theme">{m.theme}</span>
      <span class="cells" aria-hidden="true">
        {#each days as d (d.id)}<i class={{ on: store.done.has(d.id), due: t.day?.id === d.id }}></i>{/each}
      </span>
    </button>
    <div class="body">
      <div inert={!open}>
        <ul>
          {#each onlyOpen ? days.filter((d) => !store.done.has(d.id)) : days as d (d.id)}<DayRow day={d} />{/each}
        </ul>
        {#if !onlyOpen}
          <div class="own">
            <div>Ab dem 16. eigenes Lesen<small>{m.id === t.month && store.book ? `${store.book.title}, ${store.book.read} von ${store.book.total} gelesen` : 'Oder Zeit, um Offenes nachzuholen'}</small></div>
            {#if m.id === t.month}<button class="btn tight" onclick={() => openSheet({ kind: 'own' })}>{store.book ? 'Ändern' : 'Aussuchen'}</button>{/if}
          </div>
        {/if}
      </div>
    </div>
  </section>
{/snippet}

<div class="head">
  <h1 tabindex="-1">Plan</h1>
  <Segmented label="Jahr" options={[[2027, '2027'], [2028, '2028']]} value={year} change={(y) => ((year = y), (query = ''))} />
  <div class="tools end">
    <button class={['btn tight', { picked: onlyOpen }]} aria-pressed={onlyOpen} onclick={() => (onlyOpen = !onlyOpen)}>Nur offene</button>
    <button class="icon" aria-label={searching ? 'Suche schließen' : 'Eine Stelle suchen'} aria-expanded={searching} onclick={toggleSearch}>
      <span class={['swap', { turned: searching }]}><Search /><X /></span>
    </button>
  </div>
</div>

<div class={['find', { open: searching }]}>
  <div inert={!searching}>
    <input type="search" bind:this={input} bind:value={query} placeholder="Zum Beispiel Römer 8" aria-label="Eine Stelle im Plan suchen" autocomplete="off" enterkeyhint="search" onkeydown={(e) => e.key === 'Escape' && toggleSearch()} />
  </div>
</div>

{#if hits}
  <section class="card" aria-live="polite">
    {#if hits.length}
      <header><h2>{hits.length === 1 ? 'Eine Lesung' : `${hits.length} Lesungen`}</h2></header>
      <ul>{#each hits as d (d.id)}<DayRow day={d} show="month" />{/each}</ul>
    {:else}
      <p class="none">Dazu gibt es keine Lesung. Schreib den Namen eines Buches, wenn du magst mit Kapitel.</p>
    {/if}
  </section>
{:else if !months.length}
  <section class="card"><p class="none">In {year} ist nichts offen</p></section>
{:else}
  <div class="months">
    {#each halves as half, i (i)}<div>{#each half as m (m.id)}{@render monthCard(m)}{/each}</div>{/each}
  </div>
{/if}

<a class="link" href="/plan/druck"><Printer />Plan zum Ausdrucken</a>

<style>
  .tools {
    display: flex;
    gap: 4px;
  }
  .picked {
    border-color: var(--accent-text);
    background: var(--accent-wash);
  }
  .swap {
    display: grid;
  }
  /* One symbol blurs into the other. */
  .swap > :global(svg) {
    grid-area: 1 / 1;
    transition:
      opacity 0.22s,
      transform 0.3s var(--out),
      filter 0.22s;
  }
  .swap > :global(svg:last-child),
  .swap.turned > :global(svg:first-child) {
    opacity: 0;
    transform: scale(0.6);
    filter: blur(4px);
  }
  .swap.turned > :global(svg:last-child) {
    opacity: 1;
    transform: none;
    filter: none;
  }
  .find,
  .body {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.38s var(--out);
  }
  .find.open,
  .open > .body {
    grid-template-rows: 1fr;
  }
  .find > div,
  .body > div {
    overflow: hidden;
    visibility: hidden;
    transition: visibility 0.38s;
  }
  .find.open > div,
  .open > .body > div {
    visibility: visible;
  }
  .find input {
    margin: 3px 3px 18px;
    width: calc(100% - 6px);
    max-width: 480px;
  }
  .none {
    padding: 18px;
    color: var(--soft);
  }
  .month {
    background: var(--paper);
    border-radius: 20px;
    margin-bottom: 12px;
    overflow: hidden;
  }
  .title {
    width: 100%;
    padding: 15px 18px 16px;
    display: grid;
    grid-template-columns: 1fr auto auto;
    column-gap: 10px;
    align-items: center;
  }
  .title[disabled] {
    cursor: default;
  }
  .title[disabled] .chev {
    display: none;
  }
  .title:focus-visible {
    outline-offset: -4px;
    border-radius: 20px;
  }
  h2 {
    font-size: 21px;
  }
  .cnt,
  .theme,
  .chev {
    color: var(--soft);
  }
  .chev {
    display: grid;
    transition: transform 0.38s var(--out);
  }
  .open .chev {
    transform: rotate(180deg);
  }
  .theme {
    grid-column: 1/-1;
  }
  .cells {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: repeat(15, 1fr);
    gap: 3px;
    margin-top: 11px;
  }
  .cells i {
    height: 9px;
    border-radius: 3px;
    background: var(--line);
    transition: background-color 0.35s;
  }
  .cells i.on {
    background: var(--accent-shape);
  }
  .cells i.due:not(.on) {
    background: none;
    box-shadow: inset 0 0 0 1.6px var(--accent-text);
  }
  .body ul {
    border-top: 1px solid var(--line);
  }
  .own {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 13px 18px;
    border-top: 1px solid var(--line);
    background: var(--raise);
  }
  .own > div {
    flex: 1;
  }
  .own small {
    display: block;
    color: var(--soft);
    font-size: 15px;
  }
  @media (min-width: 1000px) {
    .months {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      align-items: start;
    }
  }
</style>
