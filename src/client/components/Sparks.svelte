<script lang="ts">
  /** Lights that rise once from the lower edge of their box and go out. */
  let { n = 18, high = 220 }: { n?: number; high?: number } = $props();
  const sparks = $derived(
    Array.from({ length: n }, (_, i) => {
      // Spread evenly, but not in a row.
      const chance = (k: number) => (Math.sin((i + 1) * k) * 43758.5453) % 1;
      const part = (k: number) => Math.abs(chance(k));
      return { x: ((i + part(12.99)) / n) * 100, y: high * (0.45 + part(78.23) * 0.55), side: chance(39.42) * 34, s: 3 + part(27.17) * 5, wait: part(91.7) * 0.9, time: 1.7 + part(53.1) * 1.3 };
    }),
  );
</script>

<span class="sparks" aria-hidden="true">
  {#each sparks as p, i (i)}<i style:left="{p.x}%" style:--y="{-p.y}px" style:--x="{p.side}px" style:--s="{p.s}px" style:animation-delay="{0.25 + p.wait}s" style:animation-duration="{p.time}s"></i>{/each}
</span>

<style>
  .sparks {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  i {
    position: absolute;
    bottom: 0;
    width: var(--s);
    height: var(--s);
    border-radius: 50%;
    background: var(--tg);
    box-shadow: 0 0 calc(var(--s) * 1.6) var(--tg);
    opacity: 0;
    animation: rise 2s cubic-bezier(0.2, 0.6, 0.4, 1);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translate(0, 10px) scale(0.4);
    }
    18% {
      opacity: 1;
    }
    70% {
      opacity: 0.9;
    }
    to {
      opacity: 0;
      transform: translate(var(--x), var(--y)) scale(0.8);
    }
  }
</style>
