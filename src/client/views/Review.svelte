<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { bookName, BOOKS, CHAPTERS, DAYS, MONTH_NAMES, WPM } from '../../shared/plan.ts';
  import Shelf from '../components/Shelf.svelte';
  import { today } from '../lib/clock.svelte.ts';
  import { duration, list } from '../lib/format.ts';
  import { chaptersOf } from '../lib/progress.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { dueFor, store } from '../lib/store.svelte.ts';

  let t = $derived(today());
  let chapters = $derived(chaptersOf(store.done));
  let minutes = $derived([...chapters].reduce((n, c) => n + CHAPTERS[c].words, 0) / WPM);
  let full = $derived(BOOKS.flatMap((b, i) => (b.words.every((_, c) => chapters.has(b.start + c)) ? [bookName(i)] : [])));
  let due = $derived(dueFor(store.prefs.startMonth));
  let quiz = $derived([...store.quiz.values()].reduce((s, q) => [s[0] + q[1], s[1] + q[2]], [0, 0]));
  let finished = $derived(store.own.filter((o) => o.finished && !o.deleted));

  /** Minutes read by calendar date. */
  let byDate = $derived.by(() => {
    const out = new Map<string, { min: number; titles: string[] }>();
    for (const [day, done, , on] of store.ticks.values()) {
      if (!done) continue;
      const e = out.get(on) ?? { min: 0, titles: [] };
      e.min += DAYS[day].minutes;
      e.titles.push(DAYS[day].title);
      out.set(on, e);
    }
    return out;
  });
  /** Most plan days in a row without a gap. */
  let run = $derived.by(() => {
    let best = 0;
    let now = 0;
    for (const d of DAYS) best = Math.max(best, (now = store.done.has(d.id) ? now + 1 : 0));
    return best;
  });

  let shown = $state({ y: today().year, m: today().m });
  const pad = (n: number) => String(n).padStart(2, '0');
  let cells = $derived.by(() => {
    const skip = (new Date(shown.y, shown.m - 1, 1).getDay() + 6) % 7;
    const length = new Date(shown.y, shown.m, 0).getDate();
    return [...Array<null>(skip).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
  });
  const step = (by: number) => {
    const d = new Date(shown.y, shown.m - 1 + by, 1);
    shown = { y: d.getFullYear(), m: d.getMonth() + 1 };
  };
  /** The calendar goes back to the month of the first reading. */
  let firstKey = $derived([...byDate.keys(), t.key].sort()[0].slice(0, 7));
  let isNow = $derived(shown.y === t.year && shown.m === t.m);
  let readThere = $derived([...byDate.keys()].filter((k) => k.startsWith(`${shown.y}-${pad(shown.m)}`)).length);
</script>

<h1 class="vh" tabindex="-1">Rückblick</h1>
{#if !store.done.size}
  <p class="sum">Hier siehst du später, wie weit du durch die Bibel gekommen bist. Dafür braucht es nur die erste Lesung.</p>
{:else}
  <p class="sum">
    Du hast {chapters.size} von 1189 Kapiteln gelesen. Das waren ungefähr {duration(minutes)}{#if full.length && full.length <= 4}, und {full.length === 1 ? `${full[0]} ist` : `${list(full)} sind`} ganz durch{:else if full.length}, und {full.length} Bücher sind ganz durch{/if}.
  </p>
{/if}

<section class="card">
  <header><h2>Dein Bücherregal<small>Was du gelesen hast, bekommt Farbe. Tippe auf ein Buch, um seine Kapitel zu sehen.</small></h2></header>
  <Shelf {chapters} pick={(book) => openSheet({ kind: 'book', book })} />
</section>
<div class="cols">
  <div>
    <section class="card">
      <header class="months">
        <h2>{MONTH_NAMES[shown.m - 1]} {shown.y}</h2>
        <span class="steps">
          <button class="icon" aria-label="Monat zurück" disabled={`${shown.y}-${pad(shown.m)}` <= firstKey} onclick={() => step(-1)}><ChevronLeft /></button>
          <button class="icon" aria-label="Monat vor" disabled={isNow} onclick={() => step(1)}><ChevronRight /></button>
        </span>
      </header>
      <div class="cal">
        {#each ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as d (d)}<b>{d}</b>{/each}
        {#each cells as d, i (i)}
          {#if d === null}<span></span>
          {:else}
            {const e = $derived(byDate.get(`${shown.y}-${pad(shown.m)}-${pad(d)}`))}
            <span class={['day', { on: !!e, t: isNow && d === t.d }]} style:--p="{e ? Math.min(62, 18 + e.min * 2.4) : 0}%" title={e ? `${list(e.titles)}, etwa ${e.min} Minuten` : undefined}>{d}</span>
          {/if}
        {/each}
      </div>
      <p class="soft calnote">{readThere === 0 ? 'In diesem Monat ist noch nichts gelesen' : `An ${readThere === 1 ? 'einem Tag' : `${readThere} Tagen`} gelesen, je kräftiger die Farbe, desto länger`}</p>
    </section>
  </div>
  <div>
    <section class="card">
      <header><h2>In Zahlen</h2></header>
      <dl>
        <div><dt>Bisher vorgesehene Lesungen</dt><dd class="nb">{Math.min(store.done.size, due)} von {due}</dd></div>
        <div><dt>Ohne Lücke hintereinander</dt><dd class="nb">{run === 1 ? 'eine Lesung' : `${run} Lesungen`}</dd></div>
        {#if quiz[1]}<div><dt>Quiz</dt><dd>{quiz[0]} von {quiz[1]} richtig</dd></div>{/if}
        {#if finished.length}<div><dt>Selbst ausgesucht</dt><dd>{list(finished.map((o) => o.title))}</dd></div>{/if}
      </dl>
    </section>
  </div>
</div>

<style>
  .sum {
    font-size: clamp(25px, 6.2vw, 36px);
    font-weight: 640;
    font-stretch: 84%;
    line-height: 1.2;
    margin: 2px 0 24px;
    max-width: 24em;
    text-wrap: balance;
  }
  h2 small {
    display: block;
    margin-top: 2px;
    color: var(--soft);
    font-weight: 400;
    font-size: 15px;
    line-height: 1.4;
  }
  header.months {
    align-items: center;
    padding-bottom: 6px;
  }
  .steps {
    display: flex;
    margin: -8px -10px -8px auto;
  }
  .steps button[disabled] {
    opacity: 0.3;
    cursor: default;
  }
  .cal {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 5px;
    padding: 4px 18px 10px;
    max-width: 430px;
  }
  .cal b {
    font-weight: 400;
    font-size: 14px;
    text-align: center;
    color: var(--soft);
  }
  .day {
    aspect-ratio: 1.22;
    border-radius: 8px;
    display: grid;
    place-items: center;
    font-size: 15px;
    color: var(--soft);
    background: var(--hush);
  }
  .day.on {
    background: color-mix(in oklab, var(--accent) var(--p), var(--paper));
    color: var(--ink);
  }
  .day.t {
    box-shadow: inset 0 0 0 2px var(--ink);
  }
  .calnote {
    padding: 0 18px 16px;
    font-size: 15px;
  }
  dl {
    padding-bottom: 6px;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 11px 18px;
    border-top: 1px solid var(--line);
  }
  dl div:first-child {
    border-top: 0;
  }
  dd {
    font-weight: 620;
    text-align: end;
  }
  dd.nb {
    flex: none;
  }
  .cols {
    align-items: start;
  }
  /* The calendar is just as wide as the narrow column. */
  @media (min-width: 1000px) {
    .cols > :first-child {
      order: 1;
    }
  }
</style>
