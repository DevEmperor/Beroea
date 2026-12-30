<script lang="ts">
  import type { Volume } from '../lib/shelf.ts';

  /**
   * A book as it stands on the shelf. Unread it is blank paper, and its cover grows from below with every
   * chapter. `part`: how much of it is read, 0 to 1. `wait`: when its colour appears on opening the page.
   */
  let { v, part, wait = 0 }: { v: Volume; part: number; wait?: number } = $props();
</script>

<span class={['book', `b${v.bands}`]} style:width="{v.w}px" style:height="{v.h}px" aria-hidden="true">
  <span class="back blank"><span class="title">{v.name}</span></span>
  {#if part > 0}
    <span class={['back', { whole: part === 1 }]} style:--from="{((1 - part) * 100).toFixed(1)}%" style:--cover="var(--t{v.cover})" style:--title="var({v.cover === 4 ? '--mid' : `--t${v.ink}`})" style:animation-delay="{wait}ms"><span class="title">{v.name}</span></span>
  {/if}
</span>

<style>
  .book {
    --edge: rgb(22 24 28 / 0.2);
    /* The title on the middle tone: dark on it by day, light on it in the dark. */
    --mid: var(--t0);
    position: relative;
    display: block;
    flex: none;
  }
  :global([data-theme='dark']) .book {
    --edge: rgb(236 238 241 / 0.24);
    --mid: #fff;
  }
  .back {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 4px 4px 1.5px 1.5px;
    /* Round like a real back: dark at the sides, light left of the middle. */
    background:
      linear-gradient(90deg, rgb(0 0 0 / 0.26), rgb(0 0 0 / 0) 20%, rgb(255 255 255 / 0.2) 36%, rgb(255 255 255 / 0) 58%, rgb(0 0 0 / 0.24)),
      var(--lines, none),
      var(--cover);
    color: var(--title);
    clip-path: inset(var(--from) 0 0);
    transition: clip-path 0.9s var(--out);
    animation: grow 0.8s var(--out) backwards;
  }
  @keyframes grow {
    from {
      clip-path: inset(100% 0 0);
    }
  }
  .blank {
    --title: var(--soft);
    background: var(--lines, none), var(--paper);
    box-shadow: inset 0 0 0 1px var(--edge);
    clip-path: none;
    animation: none;
  }
  .title {
    writing-mode: vertical-rl;
    rotate: 180deg;
    font-size: 14px;
    line-height: 1;
    font-weight: 620;
    font-stretch: 76%;
    white-space: nowrap;
  }
  /* Lines on the back, in the colour of the title. */
  .b0 > .back {
    --lines: linear-gradient(transparent 7px, var(--band) 7px 8.5px, transparent 8.5px 11px, var(--band) 11px 12px, transparent 12px calc(100% - 12px), var(--band) calc(100% - 12px) calc(100% - 11px), transparent calc(100% - 11px) calc(100% - 8.5px), var(--band) calc(100% - 8.5px) calc(100% - 7px), transparent calc(100% - 7px));
  }
  .b1 > .back {
    --lines: linear-gradient(transparent calc(100% - 13px), var(--band) calc(100% - 13px) calc(100% - 7px), transparent calc(100% - 7px));
  }
  .b2 > .back {
    --lines: linear-gradient(transparent 6px, var(--band) 6px 10px, transparent 10px calc(100% - 9px), var(--band) calc(100% - 9px) calc(100% - 7.5px), transparent calc(100% - 7.5px));
  }
  .back {
    --band: color-mix(in srgb, var(--title) 62%, transparent);
  }
  .blank {
    --band: var(--edge);
  }
</style>
