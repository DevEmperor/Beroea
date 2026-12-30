<script lang="ts">
  import { BOOKS } from '../../shared/plan.ts';
  import { boards, lengthOf, PARTS, VOLUMES, type Volume } from '../lib/shelf.ts';
  import Keepsake, { type Thing } from './Keepsake.svelte';
  import Spine from './Spine.svelte';

  /** All 66 books on a shelf, each as far in colour as it has been read. `chapters`: the chapters read. */
  let { chapters, pick }: { chapters: Set<number>; pick: (book: number) => void } = $props();

  /** What stands in the free places, as many as there is room for. */
  const THINGS: Thing[][] = [['tablets'], ['jar'], ['harp'], ['scroll'], ['basket'], ['letter', 'lamp', 'branch']];
  const SIDE = 14;
  const THING = 75;

  const readIn = (from: number, to: number) => {
    let n = 0;
    for (let c = BOOKS[from].start; c < BOOKS[to - 1].start + BOOKS[to - 1].words.length; c++) if (chapters.has(c)) n++;
    return n;
  };
  const part = (book: number) => readIn(book, book + 1) / BOOKS[book].words.length;

  let widths = $state<number[]>([]);
  const parts = PARTS.map(([name, from, to], i) => {
    const books = VOLUMES.slice(from, to);
    return { i, name, from, to, books, total: BOOKS.slice(from, to).reduce((n, b) => n + b.words.length, 0), wish: Math.max(name.length > 26 ? 400 : 0, lengthOf(books) + SIDE * 2 + THING + 16) };
  });
  /** The boards of a part, with what fits into the free place of each. */
  function layout(p: (typeof parts)[number]): { books: Volume[]; things: Thing[]; leans: boolean }[] {
    const room = (widths[p.i] ?? 0) - SIDE * 2;
    if (room <= 0) return [];
    const rows = boards(p.books, room);
    return rows.map((books, r) => {
      const free = room - lengthOf(books);
      const things = r === rows.length - 1 ? THINGS[p.i].slice(0, Math.max(0, Math.floor((free - 6) / (THING + 12)))) : [];
      return { books, things, leans: books.length > 3 && free - things.length * (THING + 12) > 26 };
    });
  }
  /** The last one with room beside it leans against its neighbour. */
  const LEAN = 7;
  const aside = (v: Volume) => Math.sin((LEAN * Math.PI) / 180) * Math.min(v.h, 104);
</script>

<div class="shelf">
  {#each parts as p (p.name)}
    {const n = $derived(readIn(p.from, p.to))}
    <section class="part" style:flex-basis="{p.wish}px" bind:clientWidth={widths[p.i]}>
      {#each layout(p) as row, r (r)}
        {#if r}<div class="plank"></div>{/if}
        <div class="board">
          {#each row.books as v, i (v.book)}
            {const share = $derived(part(v.book))}
            {const leans = $derived(row.leans && i === row.books.length - 1)}
            <button
              class={{ leans }}
              style:margin-inline-start={leans ? `${aside(v)}px` : undefined}
              style:--lean="{-LEAN}deg"
              aria-label="{v.name}, {Math.round(share * BOOKS[v.book].words.length)} von {BOOKS[v.book].words.length} {BOOKS[v.book].words.length === 1 ? 'Kapitel' : 'Kapiteln'} gelesen"
              onclick={() => pick(v.book)}><Spine {v} part={share} wait={v.book * 14} /></button
            >
          {/each}
          {#if row.things.length}<span class="things">{#each row.things as t (t)}<Keepsake what={t} />{/each}</span>{/if}
        </div>
      {/each}
      <h3 class={['plank named', { whole: n === p.total }]}><span>{p.name}</span><small class="nb">{n} von {p.total}</small></h3>
    </section>
  {/each}
</div>

<style>
  .shelf {
    --wall: color-mix(in oklab, var(--t5) 17%, var(--paper));
    --wood: color-mix(in oklab, var(--t5) 46%, var(--paper));
    --wood-edge: color-mix(in oklab, var(--t3) 60%, var(--paper));
    display: flex;
    flex-wrap: wrap;
    background: var(--wood);
    overflow: hidden;
  }
  :global([data-theme='dark']) .shelf {
    --wall: color-mix(in oklab, var(--t1) 34%, var(--ground));
    --wood: color-mix(in oklab, var(--t2) 62%, var(--raise));
    --wood-edge: color-mix(in oklab, var(--t0) 70%, #000);
  }
  .part {
    flex: 1 1 300px;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    /* The side wall between two parts. */
    box-shadow:
      inset 7px 0 0 -1px var(--wood),
      -1px 0 0 var(--wood-edge);
    background: var(--wall);
  }
  .board {
    display: flex;
    align-items: flex-end;
    gap: 1px;
    height: 144px;
    padding: 0 14px;
    /* The board above throws its shadow on the wall. */
    background: linear-gradient(rgb(0 0 0 / 0.17), rgb(0 0 0 / 0.04) 13px, transparent 30px);
  }
  .plank {
    position: relative;
    height: 11px;
    background: var(--wood);
    border-top: 1px solid color-mix(in oklab, var(--wood), #fff 45%);
    border-bottom: 1.5px solid var(--wood-edge);
  }
  .named {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    height: auto;
    min-height: 40px;
    margin: 0;
    padding: 7px 16px;
    line-height: 1.25;
  }
  small {
    flex: none;
    font-size: 15px;
    font-weight: 500;
  }
  button {
    flex: none;
    display: flex;
    align-items: flex-end;
    /* The whole height of the board can be tapped. */
    height: 100%;
    transition: translate 0.3s var(--out);
  }
  .leans :global(.book) {
    transform: rotate(var(--lean));
    transform-origin: 0 100%;
  }
  .things {
    display: flex;
    align-items: flex-end;
    justify-content: space-evenly;
    gap: 12px;
    flex: 1;
    padding-inline-start: 12px;
    pointer-events: none;
  }
  @media (hover: hover) {
    button:hover {
      translate: 0 -7px;
    }
  }
</style>
