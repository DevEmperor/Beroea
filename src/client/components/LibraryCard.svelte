<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { list } from '../lib/format.ts';
  import { entry, idOfBook, imageUrl, loadIndex, theIndex } from '../lib/library.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  /** What the library says about these books, as a way into it. `begins`: those that begin with today's reading. */
  let { books, begins = [], flat = false }: { books: number[]; begins?: number[]; flat?: boolean } = $props();
  $effect(() => void loadIndex().catch(() => {}));
  let parts = $derived(books.map((b) => ({ b, e: entry(idOfBook(b)) })).filter((p) => p.e));
  let news = $derived(parts.filter((p) => begins.includes(p.b)).map((p) => p.e!.title));
  let source = $derived(`${store.me?.library?.name} von ${theIndex()?.author}`);
</script>

{#if parts.length}
  <section class={{ card: !flat }}>
    {#if flat}<h3>{source}</h3>
    {:else}<header><h2>{#if news.length}Heute {news.length > 1 ? 'beginnen' : 'beginnt'} {list(news)}<small>{source}</small>{:else}{source}{/if}</h2></header>{/if}
    {#each parts as { b, e } (b)}
      <a href="/library/{e!.id}">
        <img src={imageUrl(e!.id, true)} alt="" width="480" height="265" loading="lazy" decoding="async" />
        <span class="words"><b>{e!.title}</b><span class="lead">{e!.lead}</span></span>
        <ChevronRight />
      </a>
    {/each}
  </section>
{/if}

<style>
  h2 small {
    display: block;
    margin-top: 3px;
    font-size: 15px;
    font-stretch: 100%;
    font-weight: 400;
    line-height: 1.35;
    color: var(--soft);
  }
  a {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 14px 14px 18px;
    text-decoration: none;
    border-top: 1px solid var(--line);
  }
  header + a,
  h3 + a {
    border-top: 0;
    padding-top: 6px;
  }
  section:not(.card) a {
    padding-inline: 0;
  }
  img {
    flex: none;
    width: 118px;
    height: 88px;
    object-fit: cover;
    border-radius: 13px;
    background: var(--hush);
  }
  .words {
    flex: 1;
    line-height: 1.35;
  }
  .words b {
    display: block;
    margin-bottom: 2px;
  }
  .lead {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
    color: var(--soft);
    font-size: 15px;
  }
  a > :global(svg) {
    color: var(--soft);
  }
  @media (max-width: 359px) {
    img {
      width: 84px;
      height: 74px;
    }
  }
</style>
