<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Search from '@lucide/svelte/icons/search';
  import X from '@lucide/svelte/icons/x';
  import { booksOf } from '../../shared/plan.ts';
  import { errorText } from '../lib/api.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { session } from '../lib/keep.ts';
  import { entry, idOfBook, imageUrl, lastPlace, loadIndex, searchLibrary, theIndex, type Entry, type Hit } from '../lib/library.svelte.ts';
  import { nextReading, store } from '../lib/store.svelte.ts';

  /** Everything there is in the library, to leaf through and to search. */
  const TYPED = 'beroea.library.q';
  let q = $state(session.get(TYPED) ?? '');
  let input = $state<HTMLInputElement>();
  let failed = $state('');
  let hits = $state.raw<{ hits: Hit[]; more: boolean } | null>(null);
  $effect(() => void loadIndex().catch((e) => (failed = errorText(e))));
  let index = $derived(theIndex());

  $effect(() => {
    const typed = q.trim();
    session.set(TYPED, typed || null);
    if (typed.length < 2) return void (hits = null);
    let over = false;
    const timer = setTimeout(
      () =>
        searchLibrary(typed).then(
          (r) => over || ((hits = r), (failed = '')),
          (e) => over || (failed = errorText(e)),
        ),
      160,
    );
    return () => {
      over = true;
      clearTimeout(timer);
    };
  });

  const last = lastPlace();
  let going = $derived(last ? entry(last.id) : undefined);
  /** The books of today's reading, or of the next one. */
  let current = $derived.by(() => {
    const t = today();
    const day = t.day && !store.done.has(t.day.id) ? t.day : (nextReading() ?? t.day);
    return day ? find(booksOf(day).map(idOfBook)) : [];
  });
  const find = (ids: string[]) => ids.map(entry).filter((e): e is Entry => !!e);
</script>

{#snippet line(e: Entry, sub = '')}
  <li><a class="set" href="/library/{e.id}"><span>{e.title}{#if sub}<small>{sub}</small>{/if}</span><ChevronRight /></a></li>
{/snippet}

<div class="head">
  <h1 tabindex="-1">{store.me?.library?.name}{#if index}<small>von {index.author}</small>{/if}</h1>
</div>
<label class="search">
  <Search />
  <input type="search" bind:this={input} bind:value={q} placeholder="Suchen, zum Beispiel Sabbat" aria-label="Alles durchsuchen" autocomplete="off" enterkeyhint="search" />
  {#if q}<button class="icon" aria-label="Suche leeren" onclick={() => ((q = ''), input?.focus())}><X /></button>{/if}
</label>
{#if failed}<p class="wrong" role="alert">{failed}</p>{/if}

{#if hits && q.trim().length > 1}
  <section class="card" aria-live="polite">
    {#if hits.hits.length}
      <header><h2>{hits.more ? `Die ersten ${hits.hits.length} Stellen` : hits.hits.length === 1 ? 'Eine Stelle' : `${hits.hits.length} Stellen`}</h2></header>
      <ul>
        {#each hits.hits as h (h.id + h.anchor)}
          <li><a class="hit" href="/library/{h.id}?q={encodeURIComponent(q.trim())}#{h.anchor}"><b>{entry(h.id)?.title}</b>{#if h.heading}<small>{h.heading}</small>{/if}<span>{h.before}<mark>{h.match}</mark>{h.after}</span></a></li>
        {/each}
      </ul>
    {:else}<p class="none">Dazu steht hier nichts</p>{/if}
  </section>
{:else if index}
  {#if going || current.length}
    <section class="card">
      <ul>
        {#if going && last}<li><a class="set" href="/library/{going.id}{last.anchor ? `#${last.anchor}` : ''}"><span>Weiterlesen in {going.title}{#if last.heading}<small>{last.heading}</small>{/if}</span><ChevronRight /></a></li>{/if}
        {#each current as e (e.id)}{#if e.id !== going?.id}{@render line(e, 'Das liest du gerade im Plan')}{/if}{/each}
      </ul>
    </section>
  {/if}
  {#each index.shelf as s (s.h)}
    <h2 class="part">{s.h}</h2>
    <section class="card"><ul>{#each find(s.ids) as e (e.id)}{@render line(e)}{/each}</ul></section>
    {#each s.groups ?? [] as g (g.h)}
      <h3>{g.h}</h3>
      <ul class="books">
        {#each find(g.ids) as e (e.id)}
          <li><a href="/library/{e.id}"><img src={imageUrl(e.id, true)} alt="" width="480" height="265" loading="lazy" decoding="async" />{e.title.replace(/^Prophet /, '')}</a></li>
        {/each}
      </ul>
    {/each}
  {/each}
{:else if !failed}<div class="ghost" aria-hidden="true"></div>{/if}

<style>
  h1 small {
    display: block;
    margin-top: 5px;
    font-size: 21px;
    font-stretch: 100%;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: 0;
  }
  .search {
    position: relative;
    display: block;
    max-width: 560px;
    margin-bottom: 16px;
  }
  .search > :global(svg) {
    position: absolute;
    left: 14px;
    top: 14.5px;
    color: var(--soft);
    pointer-events: none;
  }
  .search input {
    padding-inline: 46px;
  }
  .search .icon {
    position: absolute;
    right: 3px;
    top: 3px;
  }
  .part {
    font-size: 26px;
    font-stretch: 88%;
    font-weight: 720;
    margin: 30px 0 12px;
  }
  h3 {
    margin: 22px 0 11px;
  }
  li + li .set {
    border-top: 1px solid var(--line);
  }
  li:first-child .set {
    border-top: 0;
  }
  .books {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(146px, 1fr));
    gap: 16px 12px;
  }
  .books a {
    display: block;
    text-decoration: none;
    font-weight: 600;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .books img {
    display: block;
    width: 100%;
    height: auto;
    margin-bottom: 7px;
    border-radius: 14px;
    background: var(--hush);
  }
  .hit {
    display: block;
    padding: 12px 18px 13px;
    text-decoration: none;
    border-top: 1px solid var(--line);
    line-height: 1.42;
    overflow-wrap: anywhere;
  }
  .hit small,
  .hit span {
    display: block;
  }
  .hit small {
    color: var(--soft);
    font-size: 15px;
  }
  .hit span {
    margin-top: 4px;
  }
  mark {
    color: inherit;
    background: color-mix(in oklab, #f2b632 45%, transparent);
    border-radius: 4px;
    padding: 0 1px;
  }
  .none {
    padding: 20px 18px;
    color: var(--soft);
  }
  .ghost {
    height: 60vh;
    border-radius: 20px;
  }
  @media (max-width: 359px) {
    .books {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (min-width: 900px) {
    .books {
      grid-template-columns: repeat(auto-fill, minmax(178px, 1fr));
      gap: 20px 16px;
    }
  }
  @media (hover: hover) {
    .hit:hover {
      background: var(--hush);
    }
    .books a:hover {
      color: var(--accent-text);
    }
  }
</style>
