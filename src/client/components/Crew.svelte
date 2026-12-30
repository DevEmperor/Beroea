<script lang="ts">
  import { clock, today } from '../lib/clock.svelte.ts';
  import { when } from '../lib/format.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { readingOf, store } from '../lib/store.svelte.ts';
  import Avatar from './Avatar.svelte';

  /** What the others are doing, for the page "Heute". */
  let day = $derived(today().day);
  let people = $derived(
    store.mates
      .map((m) => ({ m, reading: readingOf(m), today: m.lastOn === today().key }))
      .sort((a, b) => Number(!!b.reading) - Number(!!a.reading) || (b.m.last ?? 0) - (a.m.last ?? 0)),
  );
</script>

<section class="card">
  <header><h2>Deine Gruppe</h2></header>
  <ul>
    {#each people.slice(0, 8) as { m, reading } (m.id)}
      <li>
        <Avatar name={m.name} color={m.color} picture={m.picture} live={!!reading} />
        <div class="words">
          {#if reading}
            {const min = $derived(Math.floor((clock.real - reading.from) / 60_000))}
            <b>{m.name}</b> liest gerade
            <small>{reading.label}{min > 0 ? `, seit ${min === 1 ? 'einer Minute' : `${min} Minuten`}` : ''}</small>
          {:else}
            <b>{m.name}</b>
            <small>{!m.share ? 'Zeigt den Fortschritt nicht' : m.last ? `Zuletzt gelesen ${when(m.last, clock.real)}` : 'Hat noch nicht angefangen'}</small>
          {/if}
        </div>
        {#if reading && reading.day !== null && !store.done.has(reading.day) && store.reading?.day !== reading.day}
          <button class="btn tight" onclick={() => openSheet({ kind: 'day', day: reading.day! })}>Mitlesen</button>
        {/if}
      </li>
    {/each}
  </ul>
  {#if people.length > 8 || day}<a class="all" href="/group">Alle ansehen</a>{/if}
</section>

<style>
  ul {
    padding-bottom: 6px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 13px;
    padding: 9px 18px;
    min-height: 58px;
  }
  .words {
    flex: 1;
    overflow-wrap: anywhere;
    line-height: 1.32;
  }
  small {
    display: block;
    font-size: 15px;
    color: var(--soft);
  }
  .all {
    display: flex;
    align-items: center;
    min-height: 50px;
    padding: 0 18px;
    border-top: 1px solid var(--line);
    color: var(--soft);
    text-decoration: none;
  }
  @media (hover: hover) {
    .all:hover {
      color: var(--ink);
    }
  }
</style>
