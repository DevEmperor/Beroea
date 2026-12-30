<script lang="ts">
  import Minus from '@lucide/svelte/icons/minus';
  import Plus from '@lucide/svelte/icons/plus';
  import { onMount } from 'svelte';
  import { errorText } from '../lib/api.ts';
  import { chosenPicture, cutPicture } from '../lib/picture.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Sheet from './Sheet.svelte';

  /** Which part of the photo is shown in the circle: move it with a finger, two fingers or the bar make it larger. */
  const picture = chosenPicture();
  const [w, h] = picture ? [picture.width, picture.height] : [1, 1];
  const MAX = 5;
  let zoom = $state(1);
  /** Centre of what is shown. Upright photos begin a little above the middle, where faces are. */
  let x = $state(w / 2);
  let y = $state(h > w ? Math.max(w / 2, h * 0.42) : h / 2);
  let busy = $state(false);
  /** Side of the square that is cut out, in pixels of the picture. */
  let side = $derived(Math.min(w, h) / zoom);

  let stage: HTMLDivElement;
  let view: HTMLCanvasElement;
  const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  function put(nx: number, ny: number, nz = zoom) {
    zoom = between(nz, 1, MAX);
    x = between(nx, side / 2, w - side / 2);
    y = between(ny, side / 2, h - side / 2);
  }

  $effect(() => {
    if (!picture) return;
    const ctx = view.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(picture, x - side / 2, y - side / 2, side, side, 0, 0, view.width, view.height);
  });
  onMount(() => {
    if (!picture) closeSheet();
  });

  const fingers = new Map<number, { x: number; y: number }>();
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  function down(e: PointerEvent) {
    stage.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function move(e: PointerEvent) {
    const last = fingers.get(e.pointerId);
    if (!last || fingers.size > 2) return;
    const before = spread();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // With two fingers each of them moves the picture by half.
    const scale = side / stage.getBoundingClientRect().width / fingers.size;
    put(x - (e.clientX - last.x) * scale, y - (e.clientY - last.y) * scale, before ? (zoom * spread()) / before : zoom);
  }
  const up = (e: PointerEvent) => fingers.delete(e.pointerId);
  function wheel(e: WheelEvent) {
    e.preventDefault();
    put(x, y, zoom * Math.exp(-e.deltaY / 400));
  }
  function key(e: KeyboardEvent) {
    const step = side * (e.shiftKey ? 0.1 : 0.02);
    const to = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (to) put(x + to[0], y + to[1]);
    else if (e.key === '+') put(x, y, zoom * 1.1);
    else if (e.key === '-') put(x, y, zoom / 1.1);
    else return;
    e.preventDefault();
  }

  async function apply() {
    if (!picture || busy) return;
    busy = true;
    try {
      await store.setPicture(await cutPicture(picture, x - side / 2, y - side / 2, side));
      closeSheet();
    } catch (e) {
      toast(errorText(e));
      busy = false;
    }
  }
</script>

<Sheet title="Dein Bild">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    class="stage"
    bind:this={stage}
    role="application"
    tabindex="0"
    aria-label="Ausschnitt, mit den Pfeiltasten verschieben"
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onwheel={wheel}
    onkeydown={key}
  >
    <canvas bind:this={view} width="640" height="640"></canvas>
  </div>
  <div class="zoom">
    <button class="icon" aria-label="Kleiner" disabled={zoom <= 1} onclick={() => put(x, y, zoom / 1.25)}><Minus /></button>
    <input type="range" aria-label="Größe" min="0" max="100" step="1" value={(Math.log(zoom) / Math.log(MAX)) * 100} style:--at="{(Math.log(zoom) / Math.log(MAX)) * 100}%" oninput={(e) => put(x, y, MAX ** (Number(e.currentTarget.value) / 100))} />
    <button class="icon" aria-label="Größer" disabled={zoom >= MAX} onclick={() => put(x, y, zoom * 1.25)}><Plus /></button>
  </div>
  <div class="acts">
    <button class="btn" onclick={closeSheet}>Abbrechen</button>
    <button class="btn main" disabled={busy} onclick={apply}>Übernehmen</button>
  </div>
</Sheet>

<style>
  .stage {
    position: relative;
    width: min(100%, 340px, 46dvh / var(--zoom));
    margin: 4px auto 0;
    aspect-ratio: 1;
    border-radius: 20px;
    overflow: hidden;
    touch-action: none;
    cursor: grab;
  }
  .stage:active {
    cursor: grabbing;
  }
  .stage:focus-visible {
    border-radius: 20px;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  /* What will not be seen later lies behind a veil in the colour of the sheet. */
  .stage::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle closest-side, transparent calc(100% - 9px), color-mix(in srgb, var(--paper) 72%, transparent) calc(100% - 8px));
    pointer-events: none;
  }
  .zoom {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 340px;
    margin: 14px auto 20px;
  }
  .zoom .icon[disabled] {
    opacity: 0.4;
  }
  input {
    flex: 1;
    appearance: none;
    height: 44px;
    margin: 0;
    background: none;
    cursor: pointer;
  }
  input::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: 6px;
    background: linear-gradient(90deg, var(--accent-shape) var(--at), var(--line) var(--at));
  }
  input::-moz-range-track {
    height: 6px;
    border-radius: 6px;
    background: linear-gradient(90deg, var(--accent-shape) var(--at), var(--line) var(--at));
  }
  input::-webkit-slider-thumb {
    appearance: none;
    width: 26px;
    height: 26px;
    margin-top: -10px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: #fff;
    box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
  }
  input::-moz-range-thumb {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: #fff;
    box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
  }
</style>
