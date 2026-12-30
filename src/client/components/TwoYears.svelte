<script lang="ts">
  import { daysOf } from '../../shared/plan.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { accentColor, isDark } from '../lib/device.svelte.ts';
  import { tile } from '../lib/pictures.svelte.ts';
  import { monthName, planStart, planYears } from '../lib/schedule.svelte.ts';

  /**
   * The whole plan at a glance: one field for each of the 24 months, with a bar that fills up with its 15
   * readings. A month that has been read shows its picture. With `pick` the months are buttons,
   * with `numbered` they have no names, because it is not known yet when the plan begins.
   */
  let {
    days,
    start = planStart(),
    color,
    skipped = 0,
    picked,
    pick,
    numbered = false,
  }: { days: Set<number>; start?: number; color?: string; skipped?: number; picked?: number; pick?: (month: number) => void; numbered?: boolean } = $props();

  let now = $derived(numbered ? -1 : today().month + planStart() - start);
  const label = (m: number) => (numbered ? `${m + 1}. Monat` : monthName(m, start));
  // The frame around the chosen month glides from one to the next.
  let box = $state<HTMLDivElement>();
  let width = $state(0);
  let frame = $state<{ x: number; y: number; w: number; h: number } | null>(null);
  let glides = $state(false);
  /** Not kept in the state, so that the effect does not depend on what it writes. */
  let last = { picked: -1, width: 0 };
  $effect(() => {
    const el = pick && picked !== undefined ? box?.querySelector<HTMLElement>(`[data-m="${picked}"]`) : null;
    if (!el || !width) return void (frame = null);
    // At its place at once when it appears or the page changes its width.
    glides = last.picked >= 0 && last.width === width;
    last = { picked: picked!, width };
    frame = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  });

  let read = $derived(Array.from({ length: 24 }, (_, m) => daysOf(m).filter((d) => days.has(d.id)).length));
</script>

{#snippet field(m: number)}
  {#if read[m] === 15}
    {const url = $derived(tile(m, color ?? accentColor(), isDark()))}
    {#if url}<img src={url} alt="" draggable="false" decoding="async" />{/if}
  {/if}
  {#if m === now}<i class="ribbon"></i>{/if}
  <span class="name">{numbered ? m + 1 : monthName(m, start).slice(0, 3)}</span>
  {#if read[m] < 15}<span class="bar"><i style:--part={read[m] / 15}></i></span>{/if}
{/snippet}

<div class="years" style:--shape={color} bind:this={box} bind:clientWidth={width}>
  {#each planYears(start) as y (y.from)}
    {const sum = $derived(read.slice(y.from, y.from + 12).reduce((a, b) => a + b, 0))}
    <section>
      <h3>{numbered ? (y.from ? 'Zweites Jahr' : 'Erstes Jahr') : y.label}{#if sum}<small>{sum === 1 ? 'eine Lesung' : `${sum} Lesungen`}</small>{/if}</h3>
      <div class="months">
        {#each y.months as { id: m } (m)}
          {const looks = $derived(['m', { full: read[m] === 15, now: m === now, out: m < skipped && !read[m] }])}
          {const words = $derived(`${label(m)}, ${read[m]} von 15 Lesungen${m === now ? ', jetzt' : ''}`)}
          {#if pick}
            <button type="button" data-m={m} class={looks} aria-label={words} aria-pressed={picked === m} onclick={() => pick(m)}>{@render field(m)}</button>
          {:else}
            <span class={looks} role="img" aria-label={words}>{@render field(m)}</span>
          {/if}
        {/each}
      </div>
    </section>
  {/each}
  {#if frame}<i class={['frame', { glides }]} style:translate="{frame.x}px {frame.y}px" style:width="{frame.w}px" style:height="{frame.h}px"></i>{/if}
</div>

<style>
  .years {
    container-type: inline-size;
    position: relative;
    isolation: isolate;
    display: grid;
    gap: 20px;
  }
  h3 {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    margin: 0 0 9px;
  }
  small {
    font-size: 15px;
    font-weight: 400;
    color: var(--soft);
    white-space: nowrap;
  }
  .months {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .m {
    position: relative;
    display: grid;
    align-content: end;
    gap: 8px;
    height: 68px;
    padding: 0 10px 11px;
    border-radius: 13px;
    background: var(--hush);
    overflow: hidden;
    transition:
      background-color 0.25s,
      box-shadow 0.25s,
      transform 0.2s var(--out);
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    animation: come 0.5s ease-out;
  }
  @keyframes come {
    from {
      opacity: 0;
      transform: scale(1.06);
    }
  }
  /* Until its picture is drawn the field has the colour already. */
  .full {
    background: var(--shape, var(--accent-shape));
  }
  /* The name stands on the picture, so its lower part is darker. */
  .full::after {
    content: '';
    position: absolute;
    inset: 30% 0 0;
    background: linear-gradient(transparent, rgb(10 8 14 / 0.72));
  }
  .full .name {
    color: #fff;
    font-weight: 660;
  }
  /* Only a ring, above the fields but below their names: it must never cover one on its way. It lies inside
     the field, so the chosen month is no larger than the others. The light line sets it off from a picture. */
  .frame {
    position: absolute;
    z-index: 1;
    top: 0;
    left: 0;
    border-radius: 13px;
    box-shadow:
      inset 0 0 0 3px var(--accent-text),
      inset 0 0 0 4.5px var(--paper);
    pointer-events: none;
  }
  .frame.glides {
    transition: translate 0.42s cubic-bezier(0.3, 1.1, 0.4, 1);
  }
  .name {
    position: relative;
    z-index: 2;
    font-size: 16px;
    line-height: 1;
    color: var(--soft);
    transition: color 0.25s;
  }
  .bar {
    height: 5px;
    border-radius: 5px;
    background: var(--line);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: 5px;
    background: var(--shape, var(--accent-shape));
    transform: translateX(calc((var(--part) - 1) * 104%));
    transition: transform 0.5s var(--out);
  }
  .now:not(.full) .name {
    color: var(--ink);
    font-weight: 720;
  }
  /* The ribbon lies in the month that is being read. */
  .ribbon {
    position: absolute;
    z-index: 1;
    top: 0;
    right: 11px;
    width: 11px;
    height: 28px;
    background: linear-gradient(90deg, rgb(0 0 0 / 0.2), transparent 34%, rgb(255 255 255 / 0.2) 62%, rgb(0 0 0 / 0.12)), var(--shape, var(--accent-shape));
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%);
  }
  @container (max-width: 300px) {
    .m {
      padding-inline: 8px;
    }
    .ribbon {
      right: 7px;
      width: 9px;
      height: 22px;
    }
  }
  .full .ribbon {
    background: linear-gradient(90deg, rgb(0 0 0 / 0.18), transparent 34%, transparent 62%, rgb(0 0 0 / 0.14)), #fff;
  }
  /* Before the month someone joined in: it is not expected of them. */
  .out {
    background: none;
    box-shadow: inset 0 0 0 1px var(--line);
  }
  button:active {
    transform: scale(0.96);
  }
  button[aria-pressed='true']:not(.full) {
    background: var(--accent-wash);
  }
  button[aria-pressed='true']:not(.full) .name {
    color: var(--ink);
  }
  @media (hover: hover) {
    button:not([aria-pressed='true'], .full):hover {
      background: var(--line);
    }
    img {
      transition: transform 0.6s var(--out);
    }
    button:hover img {
      transform: scale(1.05);
    }
  }
  @container (min-width: 560px) {
    .months {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
    .m {
      height: 74px;
    }
  }
</style>
