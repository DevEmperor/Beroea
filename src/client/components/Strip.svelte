<script lang="ts">
  import { today } from '../lib/clock.svelte.ts';
  import { list } from '../lib/format.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { readingOf, store } from '../lib/store.svelte.ts';
  import Avatar from './Avatar.svelte';

  /** The group in one line, for phones: who is reading now and who has read today. */
  let now = $derived(store.mates.filter((m) => readingOf(m)));
  let read = $derived(store.mates.filter((m) => !readingOf(m) && m.lastOn === today().key));
  let rest = $derived(store.mates.filter((m) => !now.includes(m) && !read.includes(m)));
  let faces = $derived([...now, ...read, ...rest].slice(0, 5));
  const names = (m: { name: string }[]) => (m.length > 3 ? `${list(m.slice(0, 2).map((x) => x.name))} und ${m.length - 2} andere` : list(m.map((x) => x.name)));
  let text = $derived(
    now.length
      ? `${names(now)} ${now.length === 1 ? 'liest' : 'lesen'} gerade${read.length ? `, ${names(read)} ${read.length === 1 ? 'hat' : 'haben'} heute schon gelesen` : ''}`
      : read.length
        ? `${names(read)} ${read.length === 1 ? 'hat' : 'haben'} heute schon gelesen`
        : 'Heute hat aus deiner Gruppe noch niemand gelesen',
  );
  let join = $derived(now.map((m) => readingOf(m)!.day).find((d) => d !== null && !store.done.has(d) && store.reading?.day !== d));
</script>

<div class="strip">
  <a href="/group">
    <span class="faces">{#each faces as m (m.id)}<Avatar name={m.name} color={m.color} picture={m.picture} live={now.includes(m)} size={32} />{/each}</span>
    <span>{text}</span>
  </a>
  {#if join !== undefined && join !== null}<button class="btn tight" onclick={() => openSheet({ kind: 'day', day: join! })}>Mitlesen</button>{/if}
</div>

<style>
  .strip {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0 14px;
    border-top: 1px solid var(--line);
    margin-bottom: 8px;
  }
  a {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 13px;
    min-height: 44px;
    text-decoration: none;
    line-height: 1.32;
  }
  .faces {
    display: flex;
    flex: none;
    gap: 3px;
    padding-inline-start: 4px;
  }
  .faces :global(.live + .avatar) {
    margin-inline-start: 4px;
  }
  /* On a phone the words stand below the faces, next to them they would be squeezed. */
  @media (max-width: 599px) {
    .strip {
      align-items: flex-start;
    }
    a {
      flex-direction: column;
      align-items: flex-start;
      gap: 7px;
    }
    .faces {
      min-height: 44px;
      align-items: center;
    }
  }
  @media (min-width: 1000px) {
    .strip {
      display: none;
    }
  }
</style>
