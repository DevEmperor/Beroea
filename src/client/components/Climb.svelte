<script lang="ts" module>
  /** On the first visit everyone walks up from the foot, later they stand where they are. */
  let climbed = false;
</script>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { Member } from '../../shared/types.ts';
  import { arrange, lift, wayUp } from '../lib/climb.ts';
  import { cover } from '../lib/cover.svelte.ts';
  import { motion } from '../lib/device.svelte.ts';
  import { readingOf } from '../lib/store.svelte.ts';
  import type { Layer } from '../scenes/kit.ts';
  import Avatar from './Avatar.svelte';
  import Layers from './Layers.svelte';

  /**
   * The month as a way up a mountain with 15 stations. Everyone stands at the station of their last reading.
   * `today`: the reading that is due (0 before the plan begins). The first person is the one looking.
   */
  let { people, today, pick, children }: { people: { m: Member; n: number; me: boolean }[]; today: number; pick: (id: string) => void; children: Snippet } = $props();

  let w = $state(0);
  let h = $state(0);
  let words = $state(0);
  let wide = $derived(w >= 620);
  let size = $derived(wide ? 46 : 42);
  let head = $derived(wide ? 0 : words);
  let way = $derived(w && h && words ? wayUp(w, h, head, wide) : null);
  let trail = $derived(way ? 'M' + way.pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') : '');

  let tools = $state.raw<{ Paint: typeof import('../scenes/kit.ts').Paint; mountain: typeof import('../scenes/mountain.ts').mountain } | null>(null);
  let names = 0;
  let picture = $derived.by((): { defs: string; layers: Layer[]; view: [number, number, number, number] } | null => {
    if (!way || !tools) return null;
    const scale = way.wide ? 1.2 : 1;
    const k = new tools.Paint(`m${names++}`);
    const layers = tools.mountain(k, way, scale);
    return { defs: k.defs, layers, view: [0, 300 - way.h / scale, way.w / scale, way.h / scale] };
  });

  let measure: CanvasRenderingContext2D | null = null;
  function chars(text: string): number {
    measure ??= document.createElement('canvas').getContext('2d');
    if (!measure) return text.length * 8;
    measure.font = `640 15px ${getComputedStyle(document.body).fontFamily}`;
    return Math.ceil(measure.measureText(text).width) + 2;
  }
  const label = (p: { m: Member; me: boolean }) => (p.me ? 'Du' : readingOf(p.m) ? `${p.m.name} liest` : p.m.name);
  let spread = $derived(way ? arrange(way, people.map((p) => ({ id: p.m.id, label: label(p), n: p.n, live: !!readingOf(p.m) })), size, today, head, chars) : null);
  let mine = $derived(people.find((p) => p.me)?.n ?? 0);

  /** They set out as soon as there is a mountain to climb. */
  let away = $state(climbed || !motion());
  $effect(() => {
    if (!picture || away) return;
    const t = setTimeout(() => (away = climbed = true), 350);
    return () => clearTimeout(t);
  });
  onMount(() => {
    void Promise.all([import('../scenes/kit.ts'), import('../scenes/mountain.ts')]).then(
      ([kit, scene]) => (tools = { Paint: kit.Paint, mountain: scene.mountain }),
      () => (away = true),
    );
  });
  $effect(() => {
    cover.tone = 1;
    cover.height = h;
    return () => (cover.height = 0);
  });
  const reads = (n: number) => (n === 1 ? 'eine Lesung' : `${n} Lesungen`);
</script>

<section class={['climb on-picture', { wide }]} bind:clientWidth={w} bind:clientHeight={h}>
  {#if picture}<div class="in"><Layers {...picture} /></div>{/if}
  <div class="words" data-ground="--t2" bind:clientHeight={words}>{@render children()}</div>
  {#if way && spread}
    <svg class="marks" width={w} height={h} aria-hidden="true">
      <path class="done" d={trail} pathLength="15" stroke-dasharray="{away ? mine : 0} 16" />
      {#each way.stations as [x, y], n (n)}
        {#if n}<circle class={{ mine: away && n <= mine }} cx={x} cy={y} r={wide ? 5 : 4.2} style:transition-delay="{away && n <= mine ? n * 90 : 0}ms" />{/if}
      {/each}
    </svg>
    {#if today}
      {const [x, y] = $derived(way.stations[today])}
      <span class="today" style:left="{x}px" style:top="{y}px" aria-hidden="true">{today}</span>
    {/if}
    <ul class={{ away }} style:--trail="path('{trail}')" style:--size="{size}px">
      {#each people as p (p.m.id)}
        {const at = $derived(spread.places.get(p.m.id)!)}
        {const n = $derived(away ? p.n : 0)}
        <li
          class={{ gone: at.hidden }}
          style:offset-distance="{(n / 15) * 100}%"
          style:--x="{way.stations[n][0]}px"
          style:--y="{way.stations[n][1]}px"
          style:transform="translate({away ? at.dx : Math.max(0, size / 2 + 9 - way.stations[0][0])}px, {-lift(size)}px)"
          style:z-index={Math.round(way.stations[p.n][1]) * 4 + (p.me ? 3 : 2 - Math.min(2, at.i))}
          style:transition-duration="{0.7 + Math.min(1.5, p.n * 0.13)}s"
        >
          <button aria-label="{p.me ? 'Du' : p.m.name}, {reads(p.n)}{readingOf(p.m) ? ', liest gerade' : ''}" onclick={() => pick(p.m.id)}>
            <Avatar name={p.m.name} color={p.m.color} picture={p.m.picture} live={!!readingOf(p.m)} {size} />
          </button>
        </li>
      {/each}
    </ul>
    <div class={['names', { away }]} data-ground="--t3" aria-hidden="true">
      {#each spread.more as m (m.station)}<span class="more" style:left="{m.x}px" style:top="{m.y}px" style:--size="{size}px">+{m.n}</span>{/each}
      {#each spread.labels as l (l.key)}<span class={['name', { ends: l.ends }]} style:left="{l.x}px" style:top="{l.y}px">{l.text}</span>{/each}
    </div>
  {/if}
</section>

<style>
  .climb {
    position: relative;
    overflow: hidden;
    margin: calc(-14px - var(--bar)) -16px 18px;
    border-radius: 0 0 28px 28px;
    clip-path: inset(0 round 0 0 28px 28px);
    padding-bottom: 392px;
    background: linear-gradient(var(--t1), var(--t3) 50%, var(--t0));
    color: var(--ink);
    isolation: isolate;
  }
  .in {
    position: absolute;
    inset: 0;
    animation: come 0.5s ease-out;
  }
  @keyframes come {
    from {
      opacity: 0;
    }
  }
  .words {
    position: relative;
    padding: calc(var(--bar) + 10px) 20px 0;
    text-shadow: 0 1px 12px color-mix(in srgb, var(--t1) 70%, transparent);
  }
  .climb.wide {
    min-height: 470px;
    padding-bottom: 0;
  }
  .wide .words {
    width: min(50%, 520px);
    padding: calc(var(--bar) + 10px) 0 0 28px;
  }
  @media (min-width: 900px) {
    .climb {
      margin: 0 0 22px;
      border-radius: 26px;
      clip-path: inset(0 round 26px);
    }
    .climb .words,
    .wide .words {
      padding: 28px 0 0 34px;
    }
  }
  .marks {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .done {
    fill: none;
    stroke: var(--tg);
    stroke-width: 3.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: drop-shadow(0 0 4px color-mix(in srgb, var(--tg) 60%, transparent));
    transition: stroke-dasharray 1.6s cubic-bezier(0.35, 0, 0.25, 1);
  }
  circle {
    fill: var(--t2);
    stroke: var(--t6);
    stroke-width: 1.8;
    transition:
      fill 0.3s,
      stroke 0.3s;
  }
  circle.mine {
    fill: var(--tg);
    stroke: var(--t2);
  }
  /* The ribbon hangs at the station that is due today. */
  .today {
    position: absolute;
    width: 24px;
    height: 34px;
    margin: 7px 0 0 -12px;
    padding-top: 5px;
    background: linear-gradient(90deg, rgb(0 0 0 / 0.14), transparent 34%, transparent 66%, rgb(0 0 0 / 0.12)), #fff;
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%);
    color: #16181c;
    font-size: 14px;
    line-height: 1.2;
    font-weight: 720;
    text-align: center;
  }
  ul {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  li {
    position: absolute;
    top: 0;
    left: 0;
    width: var(--size);
    height: var(--size);
    offset-path: var(--trail);
    offset-rotate: 0deg;
    pointer-events: auto;
  }
  .away li {
    transition:
      offset-distance 1.2s cubic-bezier(0.35, 0, 0.25, 1),
      transform 0.6s var(--out);
  }
  /* Older browsers cannot follow a line. There the faces stand at their station at once. */
  @supports not (offset-path: path('M0 0L1 1')) {
    li {
      left: calc(var(--x) - var(--size) / 2);
      top: calc(var(--y) - var(--size) / 2);
    }
  }
  .gone {
    visibility: hidden;
  }
  li button {
    display: grid;
    place-items: center;
    min-width: 44px;
    min-height: 44px;
    margin: calc((var(--size) - 44px) / 2);
    border-radius: 50%;
  }
  li :global(.avatar) {
    box-shadow:
      0 0 0 2.5px #fff,
      0 5px 14px rgb(0 0 0 / 0.4);
  }
  li :global(.avatar.live)::after {
    inset: -7px;
    border: 3px solid var(--tg);
  }
  .names span {
    position: absolute;
    white-space: nowrap;
    pointer-events: none;
  }
  .names {
    position: absolute;
    inset: 0;
    z-index: 9999;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.4s;
  }
  .names.away {
    opacity: 1;
    transition-delay: 1.1s;
  }
  .name {
    font-size: 15px;
    line-height: 20px;
    font-weight: 640;
    text-shadow:
      0 0 3px var(--t1),
      0 0 7px var(--t1),
      0 1px 12px var(--t1);
  }
  .ends {
    translate: -100%;
  }
  .more {
    display: grid;
    place-items: center;
    width: var(--size);
    height: var(--size);
    translate: -50% -50%;
    border-radius: 50%;
    background: var(--t2);
    box-shadow: 0 0 0 2.5px #fff;
    font-size: 15px;
    font-weight: 680;
  }
</style>
