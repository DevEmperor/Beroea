<script lang="ts">
  import { motion } from '../lib/device.svelte.ts';
  import { zoom } from '../lib/size.ts';

  /**
   * A wheel to turn, like on an alarm clock: with the finger, by dragging, with the mouse wheel, a tap on
   * another row, the arrow keys or by typing the number. The values repeat, so the first follows the last.
   */
  let { values, value = $bindable(), label }: { values: string[]; value: string; label: string } = $props();
  const ROW = 46;
  /** Radians from one row to the next. */
  const TURN = 0.36;
  const ROUND = ROW / TURN;

  let n = $derived(values.length);
  /** So many that nobody turns to the end in one go. When the wheel rests, it returns to the middle unseen. */
  let copies = $derived(2 * Math.ceil(100 / n) + 1);
  let rows = $derived(Array.from({ length: n * copies }, (_, i) => values[i % n]));
  let box: HTMLDivElement;
  let list: HTMLDivElement;
  let ready = false;
  let touching = false;
  /** Where the wheel is turning to. */
  let target: number | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Dragged with the mouse: without snapping, until it rests again. */
  let free = $state(false);
  let drag: { y: number; top: number; moved: boolean } | null = null;

  const home = (i: number) => Math.floor(copies / 2) * n + (i % n);
  const now = () => Math.min(rows.length - 1, Math.max(0, Math.round(box.scrollTop / ROW)));

  /** The rows lie on a cylinder: towards the edges they get flatter and closer together. */
  function draw() {
    const at = box.scrollTop / ROW;
    const mid = Math.round(at);
    for (let i = mid - 4; i <= mid + 4; i++) {
      const el = list.children[i]?.firstElementChild as HTMLElement | undefined;
      if (!el) continue;
      const angle = Math.max(-1.5, Math.min(1.5, (i - at) * TURN));
      el.style.transform = `translateY(${(ROUND * Math.sin(angle) - (i - at) * ROW).toFixed(2)}px) scaleY(${Math.cos(angle).toFixed(3)})`;
      el.style.opacity = Math.max(0.12, 1 - Math.abs(i - at) * 0.34).toFixed(2);
    }
  }

  function place(i: number) {
    box.scrollTop = i * ROW;
    draw();
  }
  // Not before it can be seen: a closed sheet has no height to scroll in.
  $effect(() => {
    const o = new ResizeObserver(() => {
      if (ready || !box.clientHeight) return;
      ready = true;
      place(home(Math.max(0, values.indexOf(value))));
    });
    o.observe(box);
    return () => {
      o.disconnect();
      clearTimeout(timer);
    };
  });

  function scrolled() {
    if (!ready) return;
    draw();
    const v = rows[now()];
    if (v !== value) value = v;
    clearTimeout(timer);
    timer = setTimeout(rest, 160);
  }
  function rest() {
    if (touching || drag) return;
    target = null;
    free = false;
    const i = now();
    const h = home(i);
    if (h !== i) place(h);
  }
  function go(i: number) {
    target = Math.min(rows.length - 1, Math.max(0, i));
    box.scrollTo({ top: target * ROW, behavior: motion() ? 'smooth' : 'instant' });
  }
  const step = (by: number) => go((target ?? now()) + by);

  let typed = '';
  let typedAt = 0;
  function key(e: KeyboardEvent) {
    const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -3, PageDown: 3 }[e.key];
    if (by) step(by);
    else if (e.key === 'Home') go(home(0));
    else if (e.key === 'End') go(home(n - 1));
    else if (/^\d$/.test(e.key)) {
      // "7" and "07" both mean seven, "1" and then "5" within a moment fifteen.
      typed = e.timeStamp - typedAt < 1200 ? typed + e.key : e.key;
      typedAt = e.timeStamp;
      let i = values.findIndex((v) => Number(v) === Number(typed));
      if (i < 0) i = values.findIndex((v) => v.startsWith(typed));
      if (i >= 0) go(home(i));
    } else return;
    e.preventDefault();
  }
  function wheel(e: WheelEvent) {
    // One notch of a mouse is one row. The fine steps of a touchpad turn it by themselves.
    if (e.ctrlKey || (e.deltaMode === 0 && Math.abs(e.deltaY) < 50)) return;
    e.preventDefault();
    step(Math.sign(e.deltaY));
  }

  function down(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { y: e.clientY, top: box.scrollTop, moved: false };
    box.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const by = (e.clientY - drag.y) / zoom();
    if (!drag.moved && Math.abs(by) < 4) return;
    drag.moved = true;
    free = true;
    box.scrollTop = drag.top - by;
  }
  function up() {
    if (!drag) return;
    const { moved } = drag;
    drag = null;
    if (moved) go(now());
  }
  function tap(e: MouseEvent) {
    if (free) return;
    // By the place on the wheel, because the rows are drawn somewhere else than they are.
    const r = box.getBoundingClientRect();
    const y = (e.clientY - r.top - r.height / 2) / zoom() / ROUND;
    step(Math.round(Math.asin(Math.max(-1, Math.min(1, y))) / TURN));
  }
</script>

<div
  class={['wheel', { free }]}
  bind:this={box}
  role="spinbutton"
  tabindex="0"
  aria-label={label}
  aria-valuenow={Number(value)}
  aria-valuetext={value}
  aria-valuemin={Number(values[0])}
  aria-valuemax={Number(values[n - 1])}
  onscroll={scrolled}
  onkeydown={key}
  onwheel={wheel}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onclick={tap}
  ontouchstart={() => (touching = true)}
  ontouchend={() => ((touching = false), clearTimeout(timer), (timer = setTimeout(rest, 160)))}
  ontouchcancel={() => (touching = false)}
>
  <div class="rows" aria-hidden="true" bind:this={list}>
    {#each rows as v, i (i)}<div><span>{v}</span></div>{/each}
  </div>
</div>

<style>
  .wheel {
    height: 230px;
    width: 92px;
    overflow-y: scroll;
    overscroll-behavior: contain;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
    border-radius: 14px;
    outline-offset: -2px;
  }
  .wheel::-webkit-scrollbar {
    display: none;
  }
  .wheel.free {
    scroll-snap-type: none;
    cursor: grabbing;
  }
  .rows {
    padding-block: 92px;
  }
  .rows > div {
    height: 46px;
    scroll-snap-align: center;
  }
  span {
    display: grid;
    place-items: center;
    height: 100%;
    font-size: 29px;
    font-weight: 620;
  }
</style>
