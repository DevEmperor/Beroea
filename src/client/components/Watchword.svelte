<script lang="ts">
  import { api } from '../lib/api.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { keep, kept, WATCHWORDS } from '../lib/keep.ts';
  import { object } from '../lib/sound.ts';

  /** "Die Losungen": both verses, unchanged, with the lines their terms ask for. */
  type Verses = [string, string, string, string];
  const isVerses = (v: unknown): v is Verses => Array.isArray(v) && v.length === 4 && v.every((s) => typeof s === 'string');
  const read = (v: unknown) => (object(v) ? v : {});
  let days = $state.raw<Record<string, unknown>>(read(kept(WATCHWORDS)));
  let key = $derived(today().key);
  let verses = $derived.by(() => {
    const v = days[key];
    return isVerses(v) ? v : null;
  });
  let asked = '';

  $effect(() => {
    const month = key.slice(0, 7);
    if (verses || asked === month) return;
    asked = month;
    api<{ days?: unknown }>(`watchwords/${month}`).then(
      (r) => {
        const found = read(r.days);
        if (!Object.keys(found).length) return;
        days = found;
        keep(WATCHWORDS, found);
      },
      () => (asked = ''),
    );
  });
</script>

{#if verses}
  <section class="words">
    <h2>Die Losungen</h2>
    <blockquote>{verses[0]}<cite>{verses[1]}</cite></blockquote>
    <blockquote>{verses[2]}<cite>{verses[3]}</cite></blockquote>
    <p class="source">
      <a href="https://www.herrnhuter.de" target="_blank" rel="noopener noreferrer">© Evangelische Brüder-Unität – Herrnhuter Brüdergemeine</a>.
      <a href="https://www.losungen.de" target="_blank" rel="noopener noreferrer">Weitere Informationen finden Sie hier</a>
    </p>
  </section>
{/if}

<style>
  /* No card: the words of the day stand on the page itself, large enough to take them in in passing. */
  .words {
    padding: 14px 4px 30px;
  }
  h2 {
    margin-bottom: 9px;
  }
  blockquote {
    font-size: 21px;
    line-height: 1.24;
    font-weight: 540;
    font-stretch: 84%;
    margin-bottom: 18px;
    text-wrap: pretty;
  }
  blockquote:first-of-type {
    font-size: clamp(27px, 7.4vw, 31px);
    line-height: 1.14;
    font-weight: 620;
    font-stretch: 80%;
    text-wrap: balance;
  }
  cite {
    display: block;
    font-style: normal;
    font-weight: 400;
    font-stretch: 100%;
    color: var(--soft);
    font-size: 15px;
    line-height: 1.4;
    margin-top: 6px;
  }
  .source {
    font-size: 13.5px;
    color: var(--soft);
  }
  .source a {
    text-decoration-color: var(--line);
    text-underline-offset: 3px;
  }
</style>
