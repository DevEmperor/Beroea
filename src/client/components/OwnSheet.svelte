<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import { cut, tidy } from '../../shared/clean.ts';
  import { bookName, BOOKS } from '../../shared/plan.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Sheet from './Sheet.svelte';

  /** What to read in the free time from the 16th on. */
  let filter = $state('');
  let mode = $state<'book' | 'other'>('book');
  let title = $state('');
  let total = $state(10);
  let earlier = $derived(store.own.filter((o) => !o.deleted));
  const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let books = $derived(BOOKS.map((b, i) => ({ b, i })).filter(({ i }) => !filter.trim() || plain(bookName(i)).includes(plain(filter.trim()))));

  function pickBook(i: number) {
    const old = earlier.find((o) => o.book === i && !o.finished);
    store.saveBook(old ? { ...old, active: 1 } : { title: bookName(i), book: i, total: BOOKS[i].words.length });
    closeSheet();
  }
  function pickOther(e: SubmitEvent) {
    e.preventDefault();
    const name = cut(tidy(title), 80);
    if (!name) return void (title = '');
    store.saveBook({ title: name, total: Math.min(1500, Math.max(1, Math.round(total) || 1)) });
    closeSheet();
  }
</script>

<Sheet title="Eigenes Lesen">
  {#snippet sub()}Vom 16. bis zum Monatsende{/snippet}

  {#if earlier.length}
    <h3>Schon ausgesucht</h3>
    <div class="opts" role="radiogroup" aria-label="Schon ausgesucht">
      {#each earlier.slice(0, 5) as o (o.id)}
        <button
          role="radio"
          aria-checked={o.active === 1}
          onclick={() => {
            store.saveBook({ ...o, active: 1, ...(o.finished ? { read: 0, finished: null } : {}) });
            closeSheet();
          }}
        >
          <span>{o.title}<small>{o.finished ? 'Fertig gelesen, noch einmal beginnen' : `${o.read} von ${o.total} Kapiteln gelesen`}</small></span>
        </button>
      {/each}
    </div>
    {const active = $derived(store.book)}
    {#if active}
      <div class="fix">
        <span>Stand bei {active.title}</span>
        <button class="btn tight" aria-label="Ein Kapitel weniger" disabled={active.read === 0} onclick={() => store.stepBook(active, -1)}>−</button>
        <b>{active.read}</b>
        <button class="btn tight" aria-label="Ein Kapitel mehr" disabled={active.read === active.total} onclick={() => store.stepBook(active, 1)}>+</button>
      </div>
      <button
        class="link"
        onclick={() => {
          const was = active;
          store.saveBook({ ...was, active: 0, deleted: 1 });
          toast(`${was.title} ist entfernt`, { action: { label: 'Rückgängig', run: () => store.saveBook(was) } });
        }}>{active.title} entfernen</button
      >
    {/if}
  {/if}

  {#if mode === 'book'}
    <h3>Ein Buch der Bibel</h3>
    <input type="search" bind:value={filter} placeholder="Buch suchen" aria-label="Buch suchen" autocomplete="off" />
    <ul class="books">
      {#each books as { b, i } (b.code)}
        <li><button onclick={() => pickBook(i)}>{bookName(i)}<small>{b.words.length === 1 ? 'ein Kapitel' : `${b.words.length} Kapitel`}</small></button></li>
      {/each}
    </ul>
    <button class="link" onclick={() => (mode = 'other')}>Etwas anderes lesen, zum Beispiel ein Buch über die Bibel</button>
  {:else}
    <h3>Etwas anderes</h3>
    <form onsubmit={pickOther}>
      <label class="field"><span>Titel</span><input type="text" bind:value={title} maxlength="80" required autocomplete="off" /></label>
      <label class="field"><span>Wie viele Kapitel oder Abschnitte?</span><input type="number" bind:value={total} min="1" max="1500" required inputmode="numeric" /></label>
      <div class="acts"><button class="btn main"><Check />Übernehmen</button><button type="button" class="btn" onclick={() => (mode = 'book')}>Zurück</button></div>
    </form>
  {/if}
</Sheet>

<style>
  .fix {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 0;
  }
  .fix span {
    flex: 1;
  }
  .fix b {
    min-width: 2.2em;
    text-align: center;
  }
  .books {
    margin: 10px 0 6px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    column-gap: 14px;
  }
  .books button {
    width: 100%;
    min-height: 54px;
    padding: 6px 0;
    border-bottom: 1px solid var(--line);
    line-height: 1.3;
  }
  .books small {
    display: block;
    color: var(--soft);
    font-size: 15px;
  }
  @media (hover: hover) {
    .books button:hover {
      color: var(--accent-text);
    }
  }
</style>
