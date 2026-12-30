<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { bookName, BOOKS, CHAPTERS, DAYS, MONTH_NAMES, WPM } from '../../shared/plan.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { duration, list } from '../lib/format.ts';
  import { chaptersOf } from '../lib/progress.ts';
  import { dueFor, store } from '../lib/store.svelte.ts';

  const PARTS: [string, number, number][] = [
    ['Mose', 0, 5],
    ['Geschichte', 5, 17],
    ['Weisheit und Lieder', 17, 22],
    ['Propheten', 22, 39],
    ['Evangelien und Apostel\u00adgeschichte', 39, 44],
    ['Briefe und Offenbarung', 44, 66],
  ];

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

  /** One bar per chapter, with a gap in between as long as there is room for one. */
  const strip = (first: number, n: number, on: boolean) => {
    const w = 100 / n - (n > 60 ? 0 : 0.5);
    let d = '';
    for (let i = 0; i < n; i++) if (chapters.has(first + i) === on) d += `M${((i * 100) / n).toFixed(2)} 0h${w.toFixed(2)}v14h-${w.toFixed(2)}z`;
    return d;
  };
  const count = (first: number, n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) if (chapters.has(first + i)) sum++;
    return sum;
  };
  /** All open on a large screen, on a phone that would be a very long list. */
  let opened = $state(matchMedia('(min-width: 1000px)').matches ? PARTS.map((p) => p[0]) : []);
</script>

{#snippet bar(first: number, n: number)}
  <svg viewBox="0 0 100 14" preserveAspectRatio="none" role="img" aria-label="{count(first, n)} von {n} Kapiteln">
    <path class="off" d={strip(first, n, false)} /><path class="on" d={strip(first, n, true)} />
  </svg>
{/snippet}

<h1 class="vh" tabindex="-1">Rückblick</h1>
{#if !store.done.size}
  <p class="sum">Hier siehst du später, wie weit du durch die Bibel gekommen bist. Dafür braucht es nur die erste Lesung.</p>
{:else}
  <p class="sum">
    Du hast {chapters.size} von 1189 Kapiteln gelesen. Das waren ungefähr {duration(minutes)}{#if full.length && full.length <= 4}, und {full.length === 1 ? `${full[0]} ist` : `${list(full)} sind`} ganz durch{:else if full.length}, und {full.length} Bücher sind ganz durch{/if}.
  </p>
{/if}

<div class="cols">
  <section class="card books">
    <header><h2>Durch die ganze Bibel</h2></header>
    {#each PARTS as [name, from, to] (name)}
      {const first = $derived(BOOKS[from].start)}
      {const n = $derived(BOOKS[to - 1].start + BOOKS[to - 1].words.length - first)}
      {const open = $derived(opened.includes(name))}
      <div class={['part', { open }]}>
        <button aria-expanded={open} onclick={() => (opened = open ? opened.filter((x) => x !== name) : [...opened, name])}>
          <h3>{name}</h3>
          <span class="soft nb">{count(first, n)} von {n}</span>
          <span class="chev"><ChevronDown /></span>
          {@render bar(first, n)}
        </button>
        <div class="fold">
          <div inert={!open}><ul>
            {#each BOOKS.slice(from, to) as b, i (b.code)}
              <li>
                <span class={{ full: count(b.start, b.words.length) === b.words.length }}>{bookName(from + i)}</span>
                {@render bar(b.start, b.words.length)}
              </li>
            {/each}
          </ul></div>
        </div>
      </div>
    {/each}
  </section>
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
    text-wrap: pretty;
  }
  .part {
    border-top: 1px solid var(--line);
  }
  header + .part {
    border-top: 0;
  }
  .part > button {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: 7px 10px;
    padding: 12px 18px 15px;
  }
  .part > button:focus-visible {
    outline-offset: -4px;
    border-radius: 16px;
  }
  .part > button > :global(svg:last-child) {
    grid-column: 1 / -1;
  }
  .books h3 {
    font-weight: 600;
  }
  .chev {
    display: grid;
    color: var(--soft);
    transition: transform 0.38s var(--out);
  }
  .open .chev {
    transform: rotate(180deg);
  }
  .fold {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.38s var(--out);
  }
  .open .fold {
    grid-template-rows: 1fr;
  }
  .fold > div {
    overflow: hidden;
    visibility: hidden;
    transition: visibility 0.38s;
  }
  .open .fold > div {
    visibility: visible;
  }
  .books ul {
    padding: 0 18px 12px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    column-gap: 34px;
  }
  .books li {
    display: grid;
    grid-template-columns: 9.4em 1fr;
    gap: 12px;
    align-items: center;
    min-height: 33px;
  }
  .books :global(svg[preserveAspectRatio]) {
    width: 100%;
    height: 14px;
    display: block;
  }
  .off {
    fill: var(--line);
  }
  .on {
    fill: var(--accent-shape);
  }
  .full {
    color: var(--accent-text);
    font-weight: 620;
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
</style>
