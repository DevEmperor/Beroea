<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cover } from '../lib/cover.svelte.ts';

  /**
   * The large picture at the top of a page with words on it. Phones show it over the full width, right up to
   * the upper edge, with the words below its middle. On a large screen it is a wide panel, and the words
   * stand in its left half. `plain`: for a page without the menu, there it reaches from edge to edge on every
   * screen.
   */
  let { picture, children, plain = false }: { picture: Snippet; children: Snippet; plain?: boolean } = $props();

  let height = $state(0);
  $effect(() => {
    cover.height = height;
    return () => (cover.height = 0);
  });
</script>

<section class={['cover on-picture', { plain }]} bind:clientHeight={height}>
  <div class="pic">{@render picture()}</div>
  <div class="words" data-ground="--t0">{@render children()}</div>
</section>

<style>
  .cover {
    position: relative;
    display: grid;
    align-content: start;
    overflow: hidden;
    margin: calc(-14px - var(--bar)) -16px 18px;
    border-radius: 0 0 28px 28px;
    background: var(--t0);
    color: var(--ink);
    isolation: isolate;
  }
  .pic {
    position: relative;
    height: clamp(270px, 82vw, 380px);
  }
  /* The picture ends in its darkest tone, and there the words begin. */
  .pic::after {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 42%;
    background: linear-gradient(transparent, color-mix(in srgb, var(--t0) 72%, transparent) 62%, var(--t0));
  }
  /* The header has to be read in front of a bright cloud as well. */
  .pic::before {
    content: '';
    position: absolute;
    z-index: 1;
    inset: 0 0 auto;
    height: 104px;
    background: linear-gradient(color-mix(in srgb, var(--t0) 74%, transparent), color-mix(in srgb, var(--t0) 52%, transparent) 46%, transparent);
  }
  .words {
    position: relative;
    margin-top: -62px;
    padding: 0 20px 24px;
    text-shadow: 0 1px 14px color-mix(in srgb, var(--t0) 70%, transparent);
  }
  .words :global(.btn) {
    text-shadow: none;
  }
  @media (max-width: 359px) {
    .pic {
      height: 236px;
    }
  }
  @media (min-width: 640px) {
    .cover {
      min-height: 410px;
      align-content: end;
    }
    .pic {
      position: absolute;
      inset: 0;
      height: auto;
    }
    .pic::after {
      inset: 0;
      height: auto;
      background:
        linear-gradient(90deg, color-mix(in srgb, var(--t0) 84%, transparent), color-mix(in srgb, var(--t0) 58%, transparent) 34%, transparent 64%),
        linear-gradient(transparent 62%, color-mix(in srgb, var(--t0) 60%, transparent));
    }
    .words {
      margin: 0;
      max-width: min(62%, 560px);
      padding: 120px 0 28px 28px;
    }
  }
  /* No header lies on it here, it is a panel of its own. */
  @media (min-width: 900px) {
    .cover:not(.plain) {
      margin: 0 0 22px;
      border-radius: 26px;
      min-height: 400px;
    }
    .cover:not(.plain) .words {
      padding: 40px 0 32px 34px;
    }
    .cover:not(.plain) .pic::before {
      display: none;
    }
  }
  .plain {
    margin: 0;
  }
  @media (min-width: 640px) {
    .plain {
      min-height: clamp(540px, 74vh / var(--zoom), 720px);
    }
    /* In line with the rest of the page, which is 880 px wide. */
    .plain .words {
      box-sizing: border-box;
      width: 100%;
      max-width: 880px;
      margin-inline: auto;
      padding: 120px 18px 46px;
    }
  }
</style>
