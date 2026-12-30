<script lang="ts">
  import { bookName, BOOKS, DAYS } from '../../shared/plan.ts';
  import { bibleLink, chapterUrl, readsWith } from '../lib/bible.ts';
  import { LibraryCard } from '../lib/lazy.svelte.ts';
  import { chaptersOf } from '../lib/progress.ts';
  import { VOLUMES } from '../lib/shelf.ts';
  import { store } from '../lib/store.svelte.ts';
  import DayRow from './DayRow.svelte';
  import Lazy from './Lazy.svelte';
  import Sheet from './Sheet.svelte';
  import Spine from './Spine.svelte';

  /** A book from the shelf: which of its chapters are read, and where the plan goes on with it. */
  let { book }: { book: number } = $props();
  let b = $derived(BOOKS[book]);
  let done = $derived(chaptersOf(store.done));
  let read = $derived(b.words.filter((_, i) => done.has(b.start + i)).length);
  // What is ticked here stays until the sheet is closed.
  const opened = new Set(store.done);
  const next = $derived.by(() => {
    const inside = (c: number) => c >= b.start && c < b.start + b.words.length;
    return DAYS.find((d) => !opened.has(d.id) && d.chapters.some(inside)) ?? null;
  });
</script>

<Sheet title={bookName(book)}>
  {#snippet lead()}<span class="stands"><Spine v={VOLUMES[book]} part={read / b.words.length} /></span>{/snippet}
  {#snippet sub()}{read === b.words.length ? (read === 1 ? 'Ganz gelesen' : `Alle ${read} Kapitel gelesen`) : `${read} von ${b.words.length} ${b.words.length === 1 ? 'Kapitel' : 'Kapiteln'} gelesen`}{/snippet}
  <ul class="chapters">
    {#each b.words as _, i (i)}
      {const url = $derived(chapterUrl(store.prefs, b.start + i))}
      {const on = $derived(done.has(b.start + i))}
      <li>
        {#if url}<a class={{ on }} {...bibleLink(url)} aria-label="Kapitel {i + 1}{on ? ', gelesen' : ''}">{i + 1}</a>
        {:else}<span class={{ on }}>{i + 1}</span>{/if}
      </li>
    {/each}
  </ul>
  {#if store.prefs.tool !== 'own'}<p class="soft note">Tippe auf ein Kapitel, dann öffnet sich {readsWith(store.prefs)}</p>{/if}
  {#if next}
    <h3>{read ? 'Im Plan geht es weiter mit' : 'Im Plan beginnt es mit'}</h3>
    <ul class="next"><DayRow day={next} show="month" /></ul>
  {/if}
  {#if store.me?.library}<div class="more"><Lazy of={LibraryCard} props={{ books: [book], flat: true }} quiet /></div>{/if}
</Sheet>

<style>
  .stands {
    display: block;
    padding: 2px 6px 6px 2px;
  }
  .chapters {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
    gap: 6px;
  }
  .chapters a,
  .chapters span {
    display: grid;
    place-items: center;
    height: 44px;
    border-radius: 11px;
    background: var(--hush);
    text-decoration: none;
    font-weight: 560;
  }
  .chapters .on {
    background: var(--accent);
    color: var(--on-accent);
  }
  .note {
    margin-top: 12px;
    font-size: 15px;
  }
  h3 {
    margin: 22px 0 4px;
  }
  .next {
    margin-inline: -15px -16px;
  }
  .more {
    margin-top: 20px;
  }
  .next :global(li) {
    background: none;
  }
  @media (hover: hover) {
    .chapters a:hover {
      box-shadow: inset 0 0 0 2px var(--accent-text);
    }
  }
</style>
