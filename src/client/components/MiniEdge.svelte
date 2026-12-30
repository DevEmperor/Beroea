<script lang="ts">
  import { onMount } from 'svelte';
  import { DAYS } from '../../shared/plan.ts';
  import { painted } from '../lib/device.svelte.ts';
  import { chaptersOf, Edge } from '../lib/edge.ts';

  /** The page edge of someone from the group. */
  let { days, color, label }: { days: Set<number>; color: string; label: string } = $props();
  let canvas: HTMLCanvasElement;
  let edge: Edge | undefined;
  onMount(() => {
    edge = new Edge(canvas, true);
    edge.color = color;
    edge.chapters = chaptersOf(days, DAYS);
    edge.paint();
    return () => edge?.destroy();
  });
  $effect(() => {
    void painted.n;
    if (!edge) return;
    edge.color = color;
    edge.chapters = chaptersOf(days, DAYS);
    edge.paint();
  });
</script>

<div role="img" aria-label={label}><canvas bind:this={canvas}></canvas></div>

<style>
  canvas {
    display: block;
    width: 100%;
    height: 26px;
  }
</style>
