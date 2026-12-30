<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Printer from '@lucide/svelte/icons/printer';
  import Search from '@lucide/svelte/icons/search';
  import X from '@lucide/svelte/icons/x';
  import { tick } from 'svelte';
  import { fly } from 'svelte/transition';
  import { bookName, BOOKS, daysOf, MONTHS } from '../../shared/plan.ts';
  import Count from '../components/Count.svelte';
  import DayRow from '../components/DayRow.svelte';
  import Scene from '../components/Scene.svelte';
  import TwoYears from '../components/TwoYears.svelte';
  import { today } from '../lib/clock.svelte.ts';
  import { motion } from '../lib/device.svelte.ts';
  import { openSheet, route } from '../lib/router.svelte.ts';
  import { word } from '../lib/format.ts';
  import { monthLabel, monthName, planStart } from '../lib/schedule.svelte.ts';
  import { searchPlan } from '../lib/search.ts';
  import { openBefore, openThisMonth, store } from '../lib/store.svelte.ts';

  let t = $derived(today());
  const clamp = (n: number) => Math.min(23, Math.max(0, Math.trunc(n)));
  // "/plan?month=5" comes from the overview on "Heute".
  const asked = route.search.get('month');
  let picked = $state(clamp(asked === null ? today().month : Number(asked) || 0));
  /** 1 when the month shown lies after the one before it: it comes from the right then. */
  let way = $state(1);
  function show(month: number) {
    if (month === picked) return;
    way = month > picked ? 1 : -1;
    picked = month;
  }
  let sheet = $state<HTMLElement>();
  /** A tap on a month in the overview. On a phone its readings lie further down, so the page moves there. */
  async function jump(month: number) {
    show(month);
    await tick();
    const y = sheet?.getBoundingClientRect().top ?? 0;
    if (y > innerHeight * 0.5) scrollBy({ top: y - 78, behavior: motion() ? 'smooth' : 'auto' });
  }
  const come = () => ({ x: way * 28, duration: motion() ? 340 : 0, delay: motion() ? 70 : 0 });
  const leave = () => ({ x: way * -28, duration: motion() ? 150 : 0 });
  let onlyOpen = $state(false);
  let searching = $state(false);
  let query = $state('');
  let input = $state<HTMLInputElement>();

  let days = $derived(daysOf(picked));
  let read = $derived(days.filter((d) => store.done.has(d.id)).length);
  /** A month shows its picture once it has been read, and the current one as on "Heute". */
  let pictured = $derived(read === 15 || picked === clamp(t.month));
  /** The last one stays while its place closes. */
  let framed = $state(0);
  let about = $state.raw<{ text: string; ref: string } | null>(null);
  $effect.pre(() => {
    if (pictured) framed = picked;
  });
  let hits = $derived(query.trim() ? searchPlan(query) : null);
  /** Everything left open, month by month. What is ticked here stays until the list is closed. */
  let kept = $state<number[]>([]);
  let open = $derived(new Set([...openBefore(), ...openThisMonth()].map((d) => d.id)));
  let openMonths = $derived(MONTHS.map((m) => ({ ...m, days: daysOf(m.id).filter((d) => open.has(d.id) || kept.includes(d.id)) })).filter((m) => m.days.length));

  function toggleSearch() {
    searching = !searching;
    if (searching) setTimeout(() => input?.focus(), 30);
    else query = '';
  }
  function choose(book: number) {
    query = bookName(book);
    input?.focus();
  }
</script>

<div class="head">
  <h1 tabindex="-1">Plan</h1>
  <div class="tools end">
    <button class={['btn tight', { picked: onlyOpen }]} aria-pressed={onlyOpen} onclick={() => ((onlyOpen = !onlyOpen), (kept = []))}>Nur offene</button>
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
    {#if hits.books.length}
      <ul>
        {#each hits.books as b (b)}
          <li><button class="set" onclick={() => choose(b)}><span>{bookName(b)}</span><span class="soft">{BOOKS[b].words.length === 1 ? 'ein Kapitel' : `${BOOKS[b].words.length} Kapitel`}</span></button></li>
        {/each}
      </ul>
    {:else if hits.days.length}
      <header><h2>{hits.days.length === 1 ? 'Eine Lesung' : `${hits.days.length} Lesungen`}</h2></header>
      <ul>{#each hits.days as d (d.id)}<DayRow day={d} show="month" />{/each}</ul>
    {:else}
      <p class="none">Dazu gibt es keine Lesung. Schreib den Namen eines Buches, wenn du magst mit Kapitel.</p>
    {/if}
  </section>
{:else if onlyOpen}
  {#each openMonths as m (m.id)}
    <section class="card">
      <header><h2>{monthLabel(planStart() + m.id)}</h2></header>
      <ul>{#each m.days as d (d.id)}<DayRow day={d} onchange={() => (kept = [...kept, d.id])} />{/each}</ul>
    </section>
  {:else}
    <section class="card"><p class="none">Es ist nichts offen geblieben</p></section>
  {/each}
{:else}
  <div class="cols">
    <div class="all">
      <section class="card overview"><TwoYears days={store.done} skipped={store.prefs.startMonth} {picked} pick={jump} /></section>
      <a class="link" href="/plan/print"><Printer />Plan zum Ausdrucken</a>
    </div>
    <section class="card month" bind:this={sheet}>
      <header>
        <h2 class="turn">
          {#key picked}<span in:fly={come()} out:fly={leave()}>{monthLabel(planStart() + picked)}<small>{MONTHS[picked].theme}</small><small class="mini">{read} von 15</small></span>{/key}
        </h2>
        <span class="steps">
          <span class="nb"><Count value={read} /> von 15</span>
          <button class="icon" aria-label="Monat zurück" disabled={picked === 0} onclick={() => show(picked - 1)}><ChevronLeft /></button>
          <button class="icon" aria-label="Monat vor" disabled={picked === 23} onclick={() => show(picked + 1)}><ChevronRight /></button>
        </span>
      </header>
      <!-- Below the buttons: they must not move away while someone taps through the months. -->
      <div class={['banner', { shown: pictured }]}>
        <div>{#if pictured || about}<div class="pic"><Scene month={framed} onshow={(p) => (about = p.scene)} />{#if about}<p data-ground="--t0">{about.text}, {about.ref}</p>{/if}</div>{/if}</div>
      </div>
      <div class="turn">
        {#key picked}
          <ul in:fly={come()} out:fly={leave()}>{#each daysOf(picked) as d (d.id)}<DayRow day={d} />{/each}</ul>
        {/key}
      </div>
      <div class="own">
        <div>Ab dem 16. eigenes Lesen<small>{picked === t.month && store.book ? `${store.book.title}, ${store.book.read} von ${store.book.total} gelesen` : 'Oder Zeit, um Offenes nachzuholen'}</small></div>
        {#if picked === t.month}<button class="btn tight" onclick={() => openSheet({ kind: 'own' })}>{store.book ? 'Ändern' : 'Aussuchen'}</button>{/if}
      </div>
      {#if read && !pictured}
        <p class="about">{read === 14 ? 'Noch eine Lesung' : `Noch ${word(15 - read)} Lesungen`}, dann bekommt der {monthName(picked)} sein Bild</p>
      {/if}
    </section>
  </div>
{/if}

<style>
  .tools {
    display: flex;
    gap: 4px;
  }
  .btn.picked {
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
  /* As wide as the cards. The room around the field is for its glow, which would be cut off otherwise. */
  .find {
    display: grid;
    grid-template-rows: 0fr;
    margin-inline: -4px;
    transition: grid-template-rows 0.38s var(--out);
  }
  .find.open {
    grid-template-rows: 1fr;
  }
  .find > div {
    overflow: hidden;
    visibility: hidden;
    transition: visibility 0.38s;
  }
  .find.open > div {
    visibility: visible;
  }
  .find input {
    display: block;
    width: calc(100% - 8px);
    margin: 4px 4px 16px;
  }
  .none {
    padding: 18px;
    color: var(--soft);
  }
  .overview {
    padding: 17px 18px 20px;
  }
  .all .link {
    margin: 0 0 18px;
  }
  /* The picture opens between the name of the month and its readings and closes again for a month without one. */
  .banner {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.42s var(--out);
  }
  .banner.shown {
    grid-template-rows: 1fr;
  }
  .banner > div {
    overflow: hidden;
  }
  .pic {
    position: relative;
    height: clamp(150px, 44vw, 210px);
  }
  .pic p {
    position: absolute;
    inset: auto 0 0;
    padding: 34px 18px 11px;
    background: linear-gradient(transparent, color-mix(in srgb, var(--t0) 88%, transparent) 76%);
    color: #fff;
    font-size: 15px;
    line-height: 1.3;
  }
  .about {
    padding: 11px 18px 14px;
    border-top: 1px solid var(--line);
    color: var(--soft);
    font-size: 15px;
    background: var(--raise);
  }
  .month header {
    align-items: center;
    border-bottom: 1px solid var(--line);
    padding: 13px 8px 13px 18px;
    gap: 4px;
  }
  .month header .steps {
    display: flex;
    align-items: center;
  }
  .steps .nb {
    margin-inline-end: 8px;
  }
  .steps {
    flex: none;
  }
  .mini {
    display: none;
  }
  /* The smallest phones have no room for the count beside the name of the month. */
  @media (max-width: 359px) {
    .steps .nb {
      display: none;
    }
    h2 .mini {
      display: block;
    }
  }
  .steps button[disabled] {
    opacity: 0.3;
    cursor: default;
  }
  /* The month that leaves and the one that comes lie on top of each other for a moment. */
  .turn {
    display: grid;
    overflow: clip;
  }
  .turn > * {
    grid-area: 1 / 1;
  }
  h2 small,
  .own small {
    display: block;
    color: var(--soft);
    font-size: 15px;
    font-weight: 400;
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
  /* On a large screen the overview stands beside the month. */
  @media (min-width: 1000px) {
    .all {
      order: 1;
      position: sticky;
      top: 30px;
    }
  }
</style>
