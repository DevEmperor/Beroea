<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import { fly } from 'svelte/transition';
  import { bookName, BOOKS } from '../../shared/plan.ts';
  import { motion } from '../lib/device.svelte.ts';
  import { finished } from '../lib/feast.svelte.ts';
  import { list } from '../lib/format.ts';
  import { navigate, route } from '../lib/router.svelte.ts';
  import { VOLUMES } from '../lib/shelf.ts';
  import { toasts } from '../lib/toasts.svelte.ts';
  import Sparks from './Sparks.svelte';
  import Spine from './Spine.svelte';

  /** A book has been read: it stands there for a moment and gets its colour. Nothing has to be answered. */
  let books = $derived(finished.books);
  let chapters = $derived(books.reduce((n, b) => n + BOOKS[b].words.length, 0));
  const close = () => {
    finished.books = [];
  };
  $effect(() => {
    if (!books.length) return;
    const t = setTimeout(close, 8000);
    return () => clearTimeout(t);
  });
  // The message with "Rückgängig" lies below it as long as it is there.
  let up = $derived(toasts.some((t) => !t.leaving));
</script>

{#if books.length}
  {#key books}
    <div class={['feast', { up }]} role="status" in:fly={{ y: 60, duration: motion() ? 480 : 0 }} out:fly={{ y: 30, duration: motion() ? 220 : 0 }}>
      <span class="stand">{#each books.slice(0, 3) as b, i (b)}<Spine v={VOLUMES[b]} part={1} wait={350 + i * 200} />{/each}<Sparks n={9} high={150} /></span>
      <div class="words">
        <!-- Several names would need many lines, and they can be read on the books. -->
        <b>{#if books.length > 1}<span class="vh">{list(books.map(bookName))}, </span>{books.length === 2 ? 'Zwei' : 'Drei'} Bücher{:else}{bookName(books[0])}{/if}</b>
        <p>Ganz gelesen{#if chapters > 1}, <span class="nb">{books.length > 1 ? 'zusammen' : 'alle'} {chapters} Kapitel</span>{/if}</p>
        {#if route.path !== '/review'}<button class="link" onclick={() => (close(), navigate('/review'))}>Im Regal ansehen</button>{/if}
      </div>
      <button class="icon" aria-label="Schließen" onclick={close}><X /></button>
    </div>
  {/key}
{/if}

<style>
  .feast {
    position: fixed;
    z-index: 30;
    left: 14px;
    right: 14px;
    bottom: calc(84px + var(--safe-b));
    max-width: 430px;
    margin-inline: auto;
    display: flex;
    align-items: flex-end;
    gap: 16px;
    padding: 16px 8px 13px 20px;
    border-radius: 24px;
    /* It stands on a board like the one in the shelf. */
    background:
      linear-gradient(var(--board), var(--board)) 0 100% / 100% 13px no-repeat,
      var(--paper);
    --board: color-mix(in oklab, var(--t5) 60%, var(--paper));
    box-shadow: var(--float);
    translate: 0 0;
    transition: translate 0.4s var(--spring);
  }
  .up {
    translate: 0 -66px;
  }
  :global([data-theme='dark']) .feast {
    --board: color-mix(in oklab, var(--t2) 70%, var(--paper));
  }
  .stand {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 1px;
    flex: none;
  }
  .words {
    flex: 1;
    align-self: center;
    padding-bottom: 14px;
    line-height: 1.3;
  }
  b {
    display: block;
    font-size: 22px;
    line-height: 1.12;
    font-weight: 720;
    font-stretch: 80%;
  }
  p {
    margin: 3px 0 0;
    color: var(--soft);
    font-size: 15px;
  }
  .link {
    margin-bottom: -8px;
    white-space: nowrap;
  }
  .icon {
    align-self: flex-start;
    margin-top: -8px;
  }
  @media (min-width: 900px) {
    .feast {
      bottom: 26px;
    }
  }
</style>
