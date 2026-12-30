<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import { BOOKS, booksOf, daysOf, DAYS, MONTHS } from '../../shared/plan.ts';
  import Count from '../components/Count.svelte';
  import Crew from '../components/Crew.svelte';
  import DayRow from '../components/DayRow.svelte';
  import Hero from '../components/Hero.svelte';
  import InstallHint from '../components/InstallHint.svelte';
  import Lazy from '../components/Lazy.svelte';
  import Steps from '../components/Steps.svelte';
  import Strip from '../components/Strip.svelte';
  import TwoYears from '../components/TwoYears.svelte';
  import Watchword from '../components/Watchword.svelte';
  import { today } from '../lib/clock.svelte.ts';
  import { capital, word } from '../lib/format.ts';
  import { LibraryCard } from '../lib/lazy.svelte.ts';
  import { navigate } from '../lib/router.svelte.ts';
  import { monthName } from '../lib/schedule.svelte.ts';
  import { nextReading, openBefore, store } from '../lib/store.svelte.ts';

  let ahead = $state(false);
  let all = $state(false);
  let allOpen = $state(false);

  let t = $derived(today());
  let month = $derived(Math.min(23, Math.max(0, t.month)));
  let days = $derived(daysOf(month));
  let read = $derived(days.filter((d) => store.done.has(d.id)).length);
  /** Six days around today, the rest on demand. */
  let first = $derived(t.month < 0 ? 0 : Math.max(0, Math.min(9, Math.min(t.d, 15) - 3)));
  let open = $derived(openBefore());
  // A reading ticked in the list of open ones stays there until the page is left, so nothing jumps away.
  let kept = $state<number[]>([]);
  let shownOpen = $derived(DAYS.filter((d) => open.includes(d) || kept.includes(d.id)));

  /** The books of today's reading, and which of them begin with it. */
  let about = $derived.by(() => {
    const day = t.day ?? nextReading();
    if (!day) return null;
    const books = booksOf(day);
    return { books, begins: t.day ? books.filter((b) => day.chapters.includes(BOOKS[b].start)) : [] };
  });

  let last = $derived(open.filter((d) => d.month === t.month - 1).length);
  let news = $derived(last > 0 && t.day !== null && t.month > store.prefs.startMonth && store.prefs.seenMonth < t.month);
</script>

<Hero bind:ahead />
<div class="cols today">
  <div>
    {#if news}
      <div class="news" role="status">
        <p>
          Der {monthName(t.month - 1)} ist vorbei. {capital(word(last))}
          {last === 1 ? 'Lesung ist offen geblieben und steht' : 'Lesungen sind offen geblieben und stehen'} jetzt unter „Noch offen“.
        </p>
        <button class="btn tight" onclick={() => store.setPrefs({ seenMonth: t.month })}>Verstanden</button>
      </div>
    {/if}
    {#if store.mates.length}<Strip />{/if}
    <InstallHint />
    <div class="narrow"><Steps /></div>
    {#if store.me?.library && about}<Lazy of={LibraryCard} props={about} quiet />{/if}
    <section class="card">
      <header>
        <h2>{monthName(month)}<small>{MONTHS[month].theme}</small></h2>
        <p class="nb"><Count value={read} /> von 15</p>
      </header>
      <ul class={['list', { all }]}>
        {#each days as d, i (d.id)}
          <div class={['slot', { shut: !all && (i < first || i > first + 5) }]}><div><DayRow day={d} /></div></div>
        {/each}
      </ul>
      <button class="fold" aria-expanded={all} onclick={() => (all = !all)}>{all ? 'Weniger zeigen' : 'Alle 15 Lesungen zeigen'}<ChevronDown /></button>
    </section>
    <section class="card years">
      <header><h2>Deine zwei Jahre</h2></header>
      <div class="pad all"><TwoYears days={store.done} skipped={store.prefs.startMonth} pick={(m) => navigate(`/plan?month=${m}`)} /></div>
    </section>
  </div>
  <div>
    <div class="broad"><Steps /></div>
    {#if store.mates.length}<div class="broad"><Crew /></div>{/if}
    {#if shownOpen.length}
      <section class="card">
        <header><h2>Noch offen</h2><p>{open.length === 1 ? 'eine Lesung' : `${open.length} Lesungen`}</p></header>
        <ul>
          {#each allOpen ? shownOpen : shownOpen.slice(0, 6) as d (d.id)}<DayRow day={d} show="month" onchange={() => (kept = [...kept, d.id])} />{/each}
        </ul>
        {#if shownOpen.length > 6}<button class="fold" aria-expanded={allOpen} onclick={() => (allOpen = !allOpen)}>{allOpen ? 'Weniger zeigen' : `Alle ${shownOpen.length} zeigen`}<ChevronDown /></button>{/if}
      </section>
    {/if}
    {#if store.prefs.watchword}<Watchword />{/if}
  </div>
</div>

<style>
  .news {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: center;
    background: var(--paper);
    border-radius: 18px;
    padding: 14px 14px 14px 18px;
    margin-bottom: 20px;
  }
  .news p {
    flex: 1 1 260px;
  }
  .news .btn {
    margin-inline-start: auto;
  }
  header h2 small {
    display: block;
    color: var(--soft);
    font-weight: 400;
    font-size: 15px;
    margin-top: 1px;
  }
  /* Folded rows keep their place in the list and grow when it opens. */
  .slot {
    display: grid;
    grid-template-rows: 1fr;
    transition: grid-template-rows 0.38s var(--out);
  }
  .slot > div {
    overflow: hidden;
    transition: visibility 0.38s;
  }
  .slot.shut {
    grid-template-rows: 0fr;
  }
  .slot.shut > div {
    visibility: hidden;
  }
  .list :global(li) {
    border-top: 1px solid var(--line);
  }
  .fold {
    border-top: 1px solid var(--line);
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 50px;
    padding: 0 18px;
    color: var(--soft);
    transition: color 0.2s;
  }
  .fold :global(svg) {
    margin-inline-start: auto;
    transition: transform 0.38s var(--out);
  }
  .fold[aria-expanded='true'] :global(svg) {
    transform: rotate(180deg);
  }
  .all {
    padding-top: 5px;
  }
  .broad {
    display: none;
  }
  /* In one column the overview comes last, on a large screen it stands below the month. */
  @media (max-width: 999px) {
    .today > div {
      display: contents;
    }
    .years {
      order: 1;
    }
  }
  @media (hover: hover) {
    .fold:hover {
      color: var(--ink);
    }
  }
  @media (min-width: 1000px) {
    .broad {
      display: block;
    }
    .narrow {
      display: none;
    }
  }
</style>
