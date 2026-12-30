<script lang="ts">
  import { BOOKS, CHAPTERS } from '../../shared/plan.ts';
  import { chapterUrl } from '../lib/bible.ts';
  import { store } from '../lib/store.svelte.ts';

  /** One button per chapter, opening it in the chosen Bible. Opened ones stay marked while the page is open. */
  let { chapters, seen = $bindable([]) }: { chapters: number[]; seen?: number[] } = $props();
  let several = $derived(new Set(chapters.map((c) => CHAPTERS[c].book)).size > 1);
</script>

<div class="chaps">
  {#each chapters as c (c)}
    {const url = $derived(chapterUrl(store.prefs, c))}
    {const b = $derived(BOOKS[CHAPTERS[c].book])}
    {#if url}
      <a href={url} target="_blank" rel="noopener noreferrer" class={{ seen: seen.includes(c) }} aria-label="{b.name} {CHAPTERS[c].chapter} öffnen" onclick={() => (seen = [...seen, c])}>
        {several ? `${b.abbr} ` : ''}{CHAPTERS[c].chapter}
      </a>
    {/if}
  {/each}
</div>
