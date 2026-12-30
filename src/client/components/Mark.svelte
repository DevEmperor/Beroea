<script lang="ts">
  /** The closed Bible with its coloured page edge. In the app the edge has the person's colour. */
  let { size = 30 }: { size?: number } = $props();
</script>

<svg class="mark" viewBox="40 56 432 416" width={size * 1.04} height={size} aria-hidden="true">
  <rect class="back" x="150" y="60" width="318" height="330" rx="34" />
  <path class="top" d="M56 150l74-62h308v284l-74 70z" />
  <path class="side" d="M364 142l74-54v284l-74 70z" />
  <rect class="front" x="44" y="138" width="326" height="330" rx="34" />
  <path class="cross" d="M207 206v204M136 272h142" />
</svg>

<style>
  svg {
    display: block;
    flex: none;
  }
  .back,
  .front {
    fill: #24272d;
  }
  :global([data-theme='dark']) .front {
    fill: #dfe2e7;
  }
  :global([data-theme='dark']) .back {
    fill: #aeb4bd;
  }
  .top {
    fill: var(--accent-shape);
  }
  .side {
    fill: color-mix(in oklab, var(--accent-shape) 78%, black);
  }
  .cross {
    fill: none;
    stroke: #fff;
    stroke-width: 44;
    stroke-linecap: round;
  }
  :global([data-theme='dark']) .cross {
    stroke: #1d2024;
  }
  /* On a picture: a white book. */
  :global(.light) .mark .front {
    fill: #fff;
  }
  :global(.light) .mark .back {
    fill: var(--t6);
  }
  :global(.light) .mark .top {
    fill: var(--t5);
  }
  :global(.light) .mark .side {
    fill: var(--t4);
  }
  :global(.light) .mark .cross {
    stroke: var(--t1);
  }
</style>
