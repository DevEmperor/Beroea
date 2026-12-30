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
  <section class="card">
    <header><h2>Die Losungen</h2></header>
    <div class="pad">
      <blockquote>{verses[0]}<cite>{verses[1]}</cite></blockquote>
      <blockquote>{verses[2]}<cite>{verses[3]}</cite></blockquote>
      <p class="source">
        <a href="https://www.herrnhuter.de" target="_blank" rel="noopener noreferrer">© Evangelische Brüder-Unität – Herrnhuter Brüdergemeine</a>.
        <a href="https://www.losungen.de" target="_blank" rel="noopener noreferrer">Weitere Informationen finden Sie hier</a>
      </p>
    </div>
  </section>
{/if}

<style>
  blockquote {
    line-height: 1.42;
    margin-bottom: 13px;
    text-wrap: pretty;
  }
  cite {
    display: block;
    font-style: normal;
    color: var(--soft);
    font-size: 15px;
    margin-top: 2px;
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
