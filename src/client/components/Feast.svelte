<script lang="ts">
  import { onMount } from 'svelte';
  import { bookName } from '../../shared/plan.ts';
  import { list } from '../lib/format.ts';
  import { closeSheet, navigate, route } from '../lib/router.svelte.ts';
  import { monthName } from '../lib/schedule.svelte.ts';
  import Scene from './Scene.svelte';
  import Sparks from './Sparks.svelte';

  /** A month has been read: its picture, large, and from now on it hangs in the plan. */
  let { month, books, all }: { month: number; books: number[]; all: boolean } = $props();

  let dialog: HTMLDialogElement;
  let about = $state.raw<{ text: string; ref: string } | null>(null);
  onMount(() => {
    dialog.showModal();
    return () => dialog.open && dialog.close();
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  aria-labelledby="feast-title"
  oncancel={(e) => {
    e.preventDefault();
    closeSheet();
  }}
  onclick={(e) => e.target === dialog && closeSheet()}
>
  <div class="card">
    <div class="pic">
      <div class="open"><Scene {month} onshow={(p) => (about = p.scene)} /></div>
      <Sparks n={22} high={230} />
    </div>
    <div class="words">
      <!-- svelte-ignore a11y_autofocus -->
      <h2 id="feast-title" tabindex="-1" autofocus>{all ? 'Die ganze Bibel ist gelesen' : `Der ${monthName(month)} ist gelesen`}</h2>
      <p>
        {#if all}Das waren 360 Lesungen und alle 1189 Kapitel.{:else if about}{about.text}, <span class="nb">{about.ref}</span>. Das Bild steht jetzt in deinem Plan.{:else}Sein Bild steht jetzt in deinem Plan.{/if}
        {#if books.length && !all}Ganz durch {books.length === 1 ? 'ist' : 'sind'} damit auch {list(books.map(bookName))}.{/if}
      </p>
      <div class="acts">
        <button class="btn main" onclick={closeSheet}>Weiter</button>
        {#if all}<button class="btn" onclick={() => navigate('/review')}>Zum Rückblick</button>
        {:else if route.path !== '/plan'}<button class="btn" onclick={() => navigate(`/plan?month=${month}`)}>Im Plan ansehen</button>{/if}
      </div>
    </div>
  </div>
</dialog>

<style>
  dialog {
    width: min(100vw / var(--zoom) - 28px, 520px);
    max-width: none;
    max-height: calc(100dvh / var(--zoom) - 28px);
    margin: auto;
    padding: 0;
    border: 0;
    border-radius: 28px;
    background: var(--paper);
    color: var(--ink);
    overflow: hidden auto;
    transition:
      scale 0.45s var(--spring),
      opacity 0.25s;
  }
  dialog::backdrop {
    background: rgb(10 12 15 / 0.62);
    transition: opacity 0.3s;
  }
  @starting-style {
    dialog[open] {
      scale: 0.9;
      opacity: 0;
    }
    dialog[open]::backdrop {
      opacity: 0;
    }
  }
  .pic {
    position: relative;
    height: clamp(210px, 62vw, 300px);
    background: var(--t1);
    overflow: hidden;
  }
  /* The picture opens like a window. */
  .open {
    position: absolute;
    inset: 0;
    animation: open 1.1s cubic-bezier(0.3, 0, 0.2, 1) 0.15s backwards;
  }
  @keyframes open {
    from {
      clip-path: circle(0 at 50% 60%);
    }
    to {
      clip-path: circle(90% at 50% 60%);
    }
  }
  .words {
    padding: 22px 22px 24px;
  }
  h2 {
    font-size: clamp(30px, 8.4vw, 40px);
    line-height: 1.04;
    font-weight: 740;
    font-stretch: 78%;
    text-wrap: balance;
  }
  p {
    margin: 10px 0 22px;
    color: var(--soft);
    text-wrap: pretty;
  }
</style>
