<script lang="ts">
  import { hexToHsv, hsvToHex, normalizeHex } from '../../shared/color.ts';
  import { errorText } from '../lib/api.ts';
  import { device, setDevice } from '../lib/device.svelte.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Sheet from './Sheet.svelte';

  /** A colour of one's own: a field for saturation and brightness, a bar for the hue, and the hex code. */
  // svelte-ignore state_referenced_locally
  const start = store.me!.color;
  const from = hexToHsv(start);
  let h = $state(from.h);
  let s = $state(from.s);
  let v = $state(from.v);
  let text = $state(start);
  let current = $derived(hsvToHex(h, s, v));

  const clamp = (n: number, max = 1) => Math.min(max, Math.max(0, n));
  function set(next: { h?: number; s?: number; v?: number }) {
    if (next.h !== undefined) h = clamp(next.h, 360);
    if (next.s !== undefined) s = clamp(next.s);
    if (next.v !== undefined) v = clamp(next.v);
    text = hsvToHex(h, s, v);
  }
  function load(color: string) {
    const c = hexToHsv(color);
    // Greys have no hue: the bar stays where it was.
    set(c.s > 0 ? c : { s: c.s, v: c.v });
  }
  function typed() {
    const color = normalizeHex(text);
    if (!color) return;
    const kept = text;
    load(color);
    text = kept;
  }

  let field: HTMLDivElement;
  let bar: HTMLDivElement;
  let drag: 'field' | 'bar' | null = null;
  function move(e: PointerEvent) {
    if (!drag) return;
    const r = (drag === 'field' ? field : bar).getBoundingClientRect();
    if (drag === 'field') set({ s: (e.clientX - r.left) / r.width, v: 1 - (e.clientY - r.top) / r.height });
    else set({ h: ((e.clientX - r.left) / r.width) * 360 });
  }
  function down(e: PointerEvent, what: 'field' | 'bar') {
    drag = what;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    el.focus({ preventScroll: true });
    move(e);
  }
  const up = () => (drag = null);
  /** Arrow keys: small steps, with Shift large ones. */
  function key(e: KeyboardEvent, what: 'field' | 'bar') {
    const x = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0;
    const y = { ArrowDown: -1, ArrowUp: 1 }[e.key] ?? 0;
    if (!x && !y) return;
    e.preventDefault();
    if (what === 'bar') set({ h: h + (x + y) * (e.shiftKey ? 30 : 3) });
    else set({ s: s + x * (e.shiftKey ? 0.1 : 0.02), v: v + y * (e.shiftKey ? 0.1 : 0.02) });
  }

  function apply() {
    const color = current;
    setDevice({ recent: [color, ...device.recent.filter((c) => c !== color)].slice(0, 7) });
    closeSheet();
    store.setMe({ color }).catch((e) => toast(errorText(e)));
  }
</script>

<Sheet title="Eigene Farbe">
  <div class="picker">
    <div
      class="shade"
      bind:this={field}
      style:--hue="hsl({h} 100% 50%)"
      role="slider"
      tabindex="0"
      aria-label="Sättigung und Helligkeit"
      aria-valuenow={Math.round(s * 100)}
      aria-valuetext="Sättigung {Math.round(s * 100)} %, Helligkeit {Math.round(v * 100)} %"
      onpointerdown={(e) => down(e, 'field')}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      onkeydown={(e) => key(e, 'field')}
    >
      <span class="knob" style:left="{s * 100}%" style:top="{(1 - v) * 100}%" style:background={current}></span>
    </div>
    <div
      class="bar"
      bind:this={bar}
      role="slider"
      tabindex="0"
      aria-label="Farbton"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(h)}
      onpointerdown={(e) => down(e, 'bar')}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      onkeydown={(e) => key(e, 'bar')}
    >
      <span class="knob" style:left="{(h / 360) * 100}%" style:background="hsl({h} 100% 50%)"></span>
    </div>
    <div class="line">
      <span class="pair" aria-hidden="true"><i style:background={start}></i><i style:background={current}></i></span>
      <label><span>Farbcode</span><input type="text" bind:value={text} oninput={typed} onblur={() => (text = current)} maxlength="7" autocomplete="off" autocapitalize="none" spellcheck="false" /></label>
    </div>
    {#if device.recent.length}
      <div>
        <p class="lab">Zuletzt verwendet</p>
        <div class="recent">
          {#each device.recent as c (c)}<button type="button" style:--c={c} aria-label={c} title={c} aria-pressed={c === current} onclick={() => load(c)}></button>{/each}
        </div>
      </div>
    {/if}
    <div class="acts">
      <button class="btn" onclick={closeSheet}>Abbrechen</button>
      <button class="btn main" onclick={apply}>Übernehmen</button>
    </div>
  </div>
</Sheet>

<style>
  .picker {
    display: grid;
    gap: 20px;
    padding-top: 6px;
  }
  .shade {
    position: relative;
    height: 200px;
    border-radius: 16px;
    background:
      linear-gradient(to top, #000, rgb(0 0 0 / 0)),
      linear-gradient(to right, #fff, rgb(255 255 255 / 0)),
      var(--hue);
    touch-action: none;
    cursor: crosshair;
  }
  .bar {
    position: relative;
    height: 20px;
    margin: 4px 11px;
    border-radius: 10px;
    background: linear-gradient(to right, #f00, #ff0 16.7%, #0f0 33.3%, #0ff 50%, #00f 66.7%, #f0f 83.3%, #f00);
    touch-action: none;
    cursor: pointer;
  }
  /* Easier to hit than it looks. */
  .bar::before {
    content: '';
    position: absolute;
    inset: -12px -11px;
  }
  .shade:focus-visible {
    border-radius: 16px;
  }
  .bar:focus-visible {
    border-radius: 10px;
    outline-offset: 4px;
  }
  .knob {
    position: absolute;
    width: 26px;
    height: 26px;
    margin: -13px 0 0 -13px;
    border-radius: 50%;
    border: 3px solid #fff;
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 0.28),
      0 2px 6px rgb(0 0 0 / 0.3);
    pointer-events: none;
  }
  .bar .knob {
    top: 50%;
  }
  .line {
    display: flex;
    align-items: flex-end;
    gap: 16px;
  }
  /* The colour until now next to the new one. */
  .pair {
    display: flex;
    flex: none;
    width: 92px;
    height: 50px;
    border-radius: 13px;
    overflow: hidden;
  }
  .pair i {
    flex: 1;
  }
  .line label {
    flex: 1;
  }
  .line label span,
  .lab {
    display: block;
    font-weight: 600;
    margin-bottom: 6px;
  }
  .recent {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 44px));
    gap: 10px;
  }
  .recent button {
    aspect-ratio: 1;
    border-radius: 12px;
    background: var(--c);
  }
  .recent button[aria-pressed='true'] {
    outline: 2.5px solid var(--ink);
    outline-offset: 2px;
  }
  .acts .main {
    flex: 1;
  }
</style>
