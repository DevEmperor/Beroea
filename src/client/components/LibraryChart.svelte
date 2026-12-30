<script lang="ts">
  import { entry, type Chart } from '../lib/library.svelte.ts';

  /** When each book was written: a bar on a common scale. What is not settled is only an outline. */
  let { x, axis, rows, note }: Chart = $props();
  let [from, to, step] = $derived(axis);
  let ticks = $derived(Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step));
  const at = (v: number) => ((Math.min(to, Math.max(from, v)) - from) / (to - from)) * 100;
  let every = $derived(ticks.length > 8 ? 2 : 1);
</script>

<figure>
  <figcaption>{x}</figcaption>
  <div class="scale" aria-hidden="true"><div>{#each ticks as t, i (t)}{#if i % every === 0}<span style:left="{at(t)}%">{Math.abs(t)}</span>{/if}{/each}</div></div>
  <ul>
    {#each rows as r (r.id)}
      <li>
        <a href="/library/{r.id}">
          <b>{entry(r.id)?.title.replace(/^Prophet /, '') ?? r.h}</b>
          <span class="when">{r.x}</span>
          <span class="track" aria-hidden="true">
            {#each ticks as t (t)}<i style:left="{at(t)}%"></i>{/each}
            <em class={{ open: r.open }} style:left="{at(r.a)}%" style:width="{at(r.b) - at(r.a)}%"></em>
          </span>
        </a>
      </li>
    {/each}
  </ul>
  {#if note}<p class="soft"><em class="open key"></em>{note}</p>{/if}
</figure>

<style>
  figcaption {
    font-weight: 620;
    margin-bottom: 14px;
  }
  .scale {
    padding-inline: 8px;
  }
  .scale div {
    position: relative;
    height: 22px;
    font-size: 14px;
    color: var(--soft);
  }
  .scale span {
    position: absolute;
    transform: translateX(-50%);
  }
  a {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 12px;
    padding: 9px 8px 10px;
    text-decoration: none;
    border-top: 1px solid var(--line);
    line-height: 1.35;
  }
  .when {
    color: var(--soft);
    text-align: end;
    font-size: 15px;
  }
  .track {
    position: relative;
    grid-column: 1 / -1;
    height: 16px;
  }
  .track i {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--line);
  }
  em {
    position: absolute;
    top: 3px;
    height: 10px;
    min-width: 10px;
    border-radius: 5px;
    background: var(--accent-shape);
  }
  /* A single year has its middle at its place. */
  em[style*='width: 0%'] {
    transform: translateX(-50%);
  }
  .open {
    background: var(--accent-wash);
    box-shadow: inset 0 0 0 1.5px var(--accent-shape);
  }
  .key {
    position: static;
    display: inline-block;
    width: 26px;
    margin-inline-end: 9px;
  }
  figure > p {
    margin-top: 12px;
    font-size: 15px;
  }
  @media (hover: hover) {
    a:hover {
      background: var(--hush);
    }
  }
</style>
