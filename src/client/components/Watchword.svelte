<script lang="ts">
  import { today } from '../lib/clock.svelte.ts';

  /** "Die Losungen": both verses, unchanged, with the lines their terms ask for. */
  type Verses = [string, string, string, string];
  const KEY = 'beroea.watchwords';
  let days = $state.raw<Record<string, Verses>>(read());
  let key = $derived(today().key);
  let verses = $derived(days[key]);
  let asked = '';

  function read(): Record<string, Verses> {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '{}');
    } catch {
      return {};
    }
  }
  $effect(() => {
    const month = key.slice(0, 7);
    if (days[key] || asked === month) return;
    asked = month;
    fetch(`/api/watchwords/${month}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r: { days: Record<string, Verses> } | null) => {
        if (!r || !Object.keys(r.days).length) return;
        days = r.days;
        localStorage.setItem(KEY, JSON.stringify(days));
      })
      .catch(() => (asked = ''));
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
