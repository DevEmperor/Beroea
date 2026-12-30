<script lang="ts">
  import { api, ApiError, errorText } from '../lib/api.ts';
  import Select from './Select.svelte';

  /** Questions to the database in its own language. The server lets nothing through that would change something. */
  type Answer = { columns: string[]; rows: (string | number | null)[][]; more: boolean };
  const READY: [string, string][] = [
    ['Alle Tabellen', "SELECT name, sql FROM sqlite_master\nWHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\'\nORDER BY name"],
    ['Alle Konten', "SELECT name, email, email_verified, datetime(created_at / 1000, 'unixepoch') AS seit\nFROM users ORDER BY created_at DESC"],
    ['Wer wie viel gelesen hat', 'SELECT u.name, COUNT(*) AS lesungen, MAX(t.read_on) AS zuletzt\nFROM ticks t JOIN users u ON u.id = t.user_id\nWHERE t.done = 1 GROUP BY u.id ORDER BY lesungen DESC'],
    ['Lesungen an jedem Tag', 'SELECT read_on AS tag, COUNT(*) AS lesungen, COUNT(DISTINCT user_id) AS leute\nFROM ticks WHERE done = 1\nGROUP BY read_on ORDER BY read_on DESC'],
    ['Neue Konten in jedem Monat', "SELECT strftime('%Y-%m', created_at / 1000, 'unixepoch') AS monat, COUNT(*) AS konten\nFROM users GROUP BY monat ORDER BY monat DESC"],
    ['Womit gelesen wird', "SELECT coalesce(json_extract(prefs, '$.tool'), 'bibleserver') AS womit, COUNT(*) AS leute\nFROM users GROUP BY womit ORDER BY leute DESC"],
    ['E-Mails in jedem Monat', 'SELECT month AS monat, count AS emails\nFROM email_quota ORDER BY month DESC'],
  ];
  let picked = $state(0);
  let sql = $state(READY[0][1]);
  let answer = $state.raw<Answer | null>(null);
  let wrong = $state('');
  let busy = $state(false);

  async function ask(e?: Event) {
    e?.preventDefault();
    if (busy || !sql.trim()) return;
    busy = true;
    wrong = '';
    try {
      answer = await api<Answer>('admin/query', { body: { sql } });
    } catch (e) {
      answer = null;
      const code = e instanceof ApiError ? e.code : '';
      wrong =
        code === 'bad-query' ? `Die Datenbank versteht das nicht: ${(e as Error).message}`
        : code === 'read-only' ? 'Hier geht nur eine einzelne Abfrage, die mit SELECT oder WITH beginnt'
        : code === 'hidden-column' ? 'Passwörter und Schlüssel bleiben auch hier verborgen'
        : errorText(e);
    } finally {
      busy = false;
    }
  }
</script>

<section class="card">
  <form class="pad" onsubmit={ask}>
    <div class="ready"><Select label="Vorbereitete Abfragen" options={READY.map(([label], value) => ({ value, label }))} value={picked} change={(i) => ((picked = i), (sql = READY[i][1]), void ask())} /></div>
    <textarea
      bind:value={sql}
      rows="5"
      aria-label="Abfrage in SQL"
      spellcheck="false"
      autocapitalize="off"
      onkeydown={(e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && ask(e)}
    ></textarea>
    <div class="acts"><button class="btn main tight" disabled={busy}>Abfragen</button></div>
    <p class="hint">Nur zum Nachsehen, ändern lässt sich hier nichts</p>
  </form>
</section>
{#if wrong}<p class="wrong" role="alert">{wrong}</p>{/if}
{#if answer}
  <section class="card">
    <header><h2>{answer.rows.length === 1 ? 'Eine Zeile' : `${answer.rows.length} Zeilen`}</h2>{#if answer.more}<p>Es gibt noch mehr, gezeigt werden 500</p>{/if}</header>
    {#if answer.rows.length}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="table" tabindex="0" role="region" aria-label="Ergebnis">
        <table>
          <thead><tr>{#each answer.columns as c (c)}<th>{c}</th>{/each}</tr></thead>
          <tbody>{#each answer.rows as r, i (i)}<tr>{#each r as v, j (j)}<td class={{ n: typeof v === 'number', none: v === null }}>{v ?? 'leer'}</td>{/each}</tr>{/each}</tbody>
        </table>
      </div>
    {/if}
  </section>
{/if}

<style>
  form {
    padding-top: 18px;
  }
  .ready {
    margin-bottom: 12px;
  }
  textarea {
    display: block;
    width: 100%;
    padding: 12px 14px;
    border-radius: 13px;
    border: 1px solid var(--field);
    background: var(--paper);
    font: max(15px, 16.1px / var(--scale)) / 1.5 ui-monospace, 'Cascadia Mono', 'Roboto Mono', monospace;
    resize: vertical;
  }
  :global([data-theme='dark']) textarea {
    background: var(--raise);
  }
  .acts {
    margin-top: 12px;
  }
  .hint {
    margin-top: 10px;
  }
  .table {
    overflow: auto;
    max-height: 70vh;
  }
  table {
    border-collapse: collapse;
    min-width: 100%;
    font-size: 15px;
  }
  th,
  td {
    padding: 9px 12px;
    text-align: start;
    vertical-align: top;
    border-top: 1px solid var(--line);
    white-space: pre-wrap;
    min-width: 90px;
    max-width: 420px;
    overflow-wrap: anywhere;
  }
  th {
    position: sticky;
    top: 0;
    background: var(--paper);
    border-top: 0;
    box-shadow: inset 0 -1px 0 var(--line);
    font-weight: 620;
    white-space: nowrap;
  }
  th:first-child,
  td:first-child {
    padding-inline-start: 18px;
  }
  .n {
    text-align: end;
  }
  .none {
    color: var(--soft);
  }
</style>
