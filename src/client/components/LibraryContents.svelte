<script lang="ts">
  import { loadPart, plain, sections } from '../lib/library.svelte.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import Sheet from './Sheet.svelte';

  /** What there is on the page below, to jump to. */
  let { id, now }: { id: string; now: string } = $props();

  function jump(anchor: string) {
    closeSheet();
    // The step back in the history comes first: it may move the page itself.
    setTimeout(() => document.getElementById(anchor)?.scrollIntoView(), 80);
  }
</script>

{#await loadPart(id) then part}
  <Sheet title={part.title}>
    <ul>
      {#each sections(part) as s (s.anchor)}
        <li><button class={['set', { now: s.anchor === now }]} aria-current={s.anchor === now ? 'true' : undefined} onclick={() => jump(s.anchor)}><span>{plain(s.x)}</span>{#if s.pg}<span class="soft nb">S. {s.pg}</span>{/if}</button></li>
      {/each}
    </ul>
  </Sheet>
{/await}

<style>
  li:first-child .set {
    border-top: 0;
  }
  .set {
    min-height: 52px;
  }
  li + li .set {
    border-top: 1px solid var(--line);
  }
  .now {
    font-weight: 650;
    color: var(--accent-text);
  }
</style>
