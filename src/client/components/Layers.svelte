<script lang="ts">
  import type { Layer } from '../scenes/kit.ts';
  import { isAwake } from '../lib/awake.svelte.ts';
  import { motion } from '../lib/device.svelte.ts';

  /**
   * A drawing in layers that lie on top of each other. What moves is a layer of its own that is only shifted,
   * turned or faded. The graphics chip does that alone, nothing is painted again.
   */
  let { defs, layers, view }: { defs: string; layers: Layer[]; view: [x: number, y: number, w: number, h: number] } = $props();

  /** These go round without a beginning: a second copy comes while the first one fades. */
  const ROUND = ['rise', 'fall', 'flow', 'rain'];

  let box: HTMLDivElement;
  let seen = $state(true);
  let height = $state(0);
  $effect(() => {
    const o = new IntersectionObserver((e) => (seen = e[e.length - 1].isIntersecting));
    o.observe(box);
    return () => o.disconnect();
  });
  let plays = $derived(motion() && seen && isAwake());
  const origin = (at?: [number, number]) => (at ? `${((at[0] - view[0]) / view[2]) * 100}% ${((at[1] - view[1]) / view[3]) * 100}%` : undefined);
</script>

{#snippet one(l: Layer, wait: number, first: boolean)}
  <svg
    class={['layer', l.move]}
    viewBox={view.join(' ')}
    preserveAspectRatio="none"
    style:transform-origin={origin(l.at)}
    style:animation-duration={l.move ? `${l.time ?? 8}s` : undefined}
    style:animation-delay={wait ? `${-wait}s` : undefined}>{#if first}<defs>{@html defs}</defs>{/if}{@html l.s}</svg
  >
{/snippet}

<div class={['layers', { rests: !plays }]} bind:this={box} bind:clientHeight={height} style:--u="{height / view[3]}px" aria-hidden="true">
  {#each layers as l, i (i)}
    {@render one(l, l.wait ?? 0, i === 0)}
    {#if l.move && ROUND.includes(l.move) && motion()}{@render one(l, (l.wait ?? 0) + (l.time ?? 8) / 2, false)}{/if}
  {/each}
</div>

<style>
  .layers {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    contain: strict;
  }
  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    /* One by one: the build turns the short form without a name into "none". */
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
    animation-direction: alternate;
    animation-fill-mode: both;
  }
  .rests > .layer {
    animation-play-state: paused;
  }
  .drift {
    animation-name: drift;
  }
  @keyframes drift {
    from {
      transform: translateX(calc(var(--u) * -8));
    }
    to {
      transform: translateX(calc(var(--u) * 8));
    }
  }
  .twinkle {
    animation-name: twinkle;
  }
  @keyframes twinkle {
    to {
      opacity: 0.35;
    }
  }
  .shine {
    animation-name: shine;
  }
  @keyframes shine {
    to {
      opacity: 0.66;
    }
  }
  .float {
    animation-name: float;
  }
  @keyframes float {
    from {
      transform: translateY(calc(var(--u) * 3));
    }
    to {
      transform: translateY(calc(var(--u) * -4));
    }
  }
  .bob {
    animation-name: bob;
  }
  @keyframes bob {
    from {
      transform: translateY(calc(var(--u) * 2)) rotate(-2.4deg);
    }
    to {
      transform: translateY(calc(var(--u) * -2.5)) rotate(2.4deg);
    }
  }
  .sway {
    animation-name: sway;
  }
  @keyframes sway {
    from {
      transform: rotate(-0.55deg);
    }
    to {
      transform: rotate(0.55deg);
    }
  }
  .shimmer {
    animation-name: shimmer;
  }
  @keyframes shimmer {
    from {
      transform: translate(calc(var(--u) * -6), var(--u));
    }
    to {
      transform: translate(calc(var(--u) * 6), calc(var(--u) * -1));
    }
  }
  .tremble {
    animation-name: tremble;
  }
  @keyframes tremble {
    to {
      transform: translate(calc(var(--u) * 1.5), calc(var(--u) * 4));
    }
  }
  .leap {
    animation-name: leap;
  }
  @keyframes leap {
    from {
      transform: translateY(calc(var(--u) * 4));
    }
    to {
      transform: translateY(calc(var(--u) * -5));
    }
  }
  /* Birds ride on the wind in a flat round. */
  .glide {
    animation-name: glide;
    animation-direction: normal;
  }
  @keyframes glide {
    25% {
      transform: translate(calc(var(--u) * 9), calc(var(--u) * -4));
    }
    50% {
      transform: translate(calc(var(--u) * 15), calc(var(--u) * 1));
    }
    75% {
      transform: translate(calc(var(--u) * 6), calc(var(--u) * 4));
    }
  }
  .flicker {
    animation-name: flicker;
    animation-direction: normal;
  }
  @keyframes flicker {
    20% {
      transform: scale(0.97, 1.05);
      opacity: 0.93;
    }
    42% {
      transform: scale(1.02, 0.97);
      opacity: 1;
    }
    63% {
      transform: scale(0.96, 1.07);
      opacity: 0.88;
    }
    82% {
      transform: scale(1.01, 0.98);
      opacity: 0.97;
    }
  }
  /* Dark most of the time, then twice in quick succession. */
  .flash {
    animation-name: flash;
    animation-direction: normal;
    animation-timing-function: linear;
  }
  @keyframes flash {
    0%,
    7% {
      opacity: 1;
    }
    12%,
    60% {
      opacity: 0;
    }
    61% {
      opacity: 0.9;
    }
    63% {
      opacity: 0.15;
    }
    64.5%,
    70% {
      opacity: 1;
    }
    76%,
    97% {
      opacity: 0;
    }
  }
  .rise,
  .fall,
  .flow,
  .rain,
  .gust {
    animation-direction: normal;
    animation-timing-function: linear;
  }
  .rise {
    animation-name: rise;
  }
  @keyframes rise {
    from {
      transform: translateY(calc(var(--u) * 14));
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    to {
      transform: translateY(calc(var(--u) * -14));
      opacity: 0;
    }
  }
  .fall {
    animation-name: fall;
  }
  @keyframes fall {
    from {
      transform: translate(calc(var(--u) * 14), calc(var(--u) * -26));
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    to {
      transform: translate(calc(var(--u) * -14), calc(var(--u) * 26));
      opacity: 0;
    }
  }
  .flow {
    animation-name: flow;
  }
  @keyframes flow {
    from {
      transform: translateY(calc(var(--u) * -4));
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    to {
      transform: translateY(calc(var(--u) * 4));
      opacity: 0;
    }
  }
  .rain {
    animation-name: rain;
  }
  @keyframes rain {
    from {
      transform: translate(calc(var(--u) * 17), calc(var(--u) * -40));
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    to {
      transform: translate(calc(var(--u) * -17), calc(var(--u) * 40));
      opacity: 0;
    }
  }
  .gust {
    animation-name: gust;
  }
  @keyframes gust {
    from {
      transform: translateX(calc(var(--u) * -40));
      opacity: 0;
    }
    30%,
    60% {
      opacity: 1;
    }
    to {
      transform: translateX(calc(var(--u) * 50));
      opacity: 0;
    }
  }
  /* The sun comes up once and stays. */
  .dawn {
    animation-name: dawn;
    animation-direction: normal;
    animation-iteration-count: 1;
    animation-timing-function: ease-out;
  }
  @keyframes dawn {
    from {
      transform: translateY(calc(var(--u) * 26));
    }
  }
</style>
