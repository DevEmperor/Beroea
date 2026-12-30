<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import { onMount, type Snippet } from 'svelte';
  import { motion } from '../lib/device.svelte.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { zoom } from '../lib/size.ts';

  /**
   * A sheet that comes up from the bottom of a phone and stands in the middle of a large screen. It closes
   * with the button, "back", Escape, a tap next to it, and by pulling it down.
   */
  let { title, big = false, lead, sub, children }: { title: string; big?: boolean; lead?: Snippet; sub?: Snippet; children: Snippet } = $props();

  let dialog: HTMLDialogElement;
  let body: HTMLDivElement;
  let pulled = $state(0);
  let dragging = $state(false);
  let from = 0;
  let last = { y: 0, t: 0, v: 0 };

  onMount(() => {
    dialog.showModal();
    return () => dialog.open && dialog.close();
  });

  const phone = () => matchMedia('(max-width: 699px)').matches;
  function down(e: PointerEvent) {
    if (!phone() || e.button !== 0 || (e.target as Element).closest('button, a')) return;
    dragging = true;
    from = e.clientY;
    last = { y: e.clientY, t: e.timeStamp, v: 0 };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    const d = (e.clientY - from) / zoom();
    // Upwards it gives a little, like a rubber band.
    pulled = d >= 0 ? d : -(1 - 1 / (1 - d / 90)) * 34;
    const dt = e.timeStamp - last.t;
    if (dt > 0) last = { y: e.clientY, t: e.timeStamp, v: (e.clientY - last.y) / dt };
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    if (pulled > dialog.offsetHeight * 0.3 || (last.v > 0.5 && pulled > 20)) {
      if (motion()) pulled = dialog.offsetHeight + 40;
      setTimeout(closeSheet, motion() ? 160 : 0);
    } else pulled = 0;
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  aria-labelledby="sheet-title"
  class={{ dragging }}
  style:--pulled="{pulled}px"
  oncancel={(e) => {
    e.preventDefault();
    closeSheet();
  }}
  onclick={(e) => e.target === dialog && closeSheet()}
>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="top" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {@render lead?.()}
    <div class="words">
      <!-- svelte-ignore a11y_autofocus -->
      <h2 id="sheet-title" class={{ big, ref: big }} tabindex="-1" autofocus>{title}</h2>
      {#if sub}<p class="soft">{@render sub()}</p>{/if}
    </div>
    <button class="icon" aria-label="Schließen" onclick={closeSheet}><X /></button>
  </div>
  <div class="body" bind:this={body}>{@render children()}</div>
</dialog>

<style>
  dialog {
    border: 0;
    padding: 0;
    color: var(--ink);
    background: var(--paper);
    width: calc(100vw / var(--zoom));
    max-width: none;
    max-height: min(90dvh / var(--zoom), 860px);
    margin: auto auto 0;
    border-radius: 24px 24px 0 0;
    overflow: hidden;
    flex-direction: column;
    transform: translateY(var(--pulled));
    transition:
      transform 0.34s var(--out),
      translate 0.42s var(--out);
  }
  dialog[open] {
    display: flex;
    translate: 0 0;
  }
  .dragging {
    transition: none;
  }
  /* Room below, so pulling it up does not show what is behind. */
  dialog::after {
    content: '';
    flex: none;
    height: 0;
    box-shadow: 0 0 0 0 var(--paper);
  }
  dialog::backdrop {
    background: rgb(10 12 15 / 0.5);
    transition: opacity 0.3s;
  }
  @starting-style {
    dialog[open] {
      translate: 0 100%;
    }
    dialog[open]::backdrop {
      opacity: 0;
    }
  }
  .top {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 24px 10px 6px 20px;
    position: relative;
    touch-action: none;
  }
  .top::before {
    content: '';
    position: absolute;
    top: 8px;
    left: 50%;
    width: 40px;
    height: 4px;
    margin-left: -20px;
    border-radius: 4px;
    background: var(--line);
  }
  .words {
    flex: 1;
    padding-top: 6px;
  }
  h2 {
    font-size: 22px;
    line-height: 1.2;
    overflow-wrap: break-word;
  }
  h2.big {
    font-size: clamp(30px, 8.5vw, 38px);
    line-height: 1.06;
    font-weight: 720;
    margin-bottom: 4px;
    width: fit-content;
  }
  .body {
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 8px 20px calc(24px + var(--safe-b));
  }
  .body :global(.set) {
    padding-inline: 0;
  }
  .body :global(h3) {
    margin: 22px 0 9px;
  }
  .body :global(h3:first-child) {
    margin-top: 6px;
  }
  @media (min-width: 700px) {
    dialog {
      width: min(100vw / var(--zoom) - 40px, 560px);
      margin: auto;
      border-radius: 24px;
      transition:
        translate 0.32s var(--out),
        opacity 0.24s;
    }
    @starting-style {
      dialog[open] {
        translate: 0 24px;
        opacity: 0;
      }
    }
    .top {
      padding-top: 16px;
      touch-action: auto;
    }
    .top::before {
      display: none;
    }
  }
</style>
