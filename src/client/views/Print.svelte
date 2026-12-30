<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Printer from '@lucide/svelte/icons/printer';
  import { daysOf } from '../../shared/plan.ts';
  import Mark from '../components/Mark.svelte';
  import Select from '../components/Select.svelte';
  import Switch from '../components/Switch.svelte';
  import { back } from '../lib/router.svelte.ts';
  import { monthName, monthOption, planStart, planYears, setPlanStart, startChoices } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  /** The whole plan on two sheets of A4, one for each year. */
  let marked = $state(true);
  /** "2. Könige 24–25, 2. Chronik 36" may break after the comma only. */
  const breaking = (title: string) => title.split(', ').map((t) => t.replace(/ /g, '\u00a0')).join(', ');
</script>

<div class="screen">
  <button class="link" onclick={() => back('/')}><ArrowLeft />Zurück</button>
  <div class="head">
    <h1 tabindex="-1">Die Bibel in zwei Jahren</h1>
    <button class="btn main end" onclick={() => print()}><Printer />Drucken</button>
  </div>
  <p class="soft">Der ganze Plan auf zwei Seiten. Im Druckfenster kannst du ihn auch als PDF speichern.</p>
  {#if store.phase === 'guest'}
    <div class="begin"><span>Beginnt im</span><Select label="Beginn des Plans" columns={3} options={startChoices(planStart()).map((n) => monthOption(n))} value={planStart()} change={setPlanStart} /></div>
  {/if}
  {#if store.done.size}<div class="opt"><Switch on={marked} change={(v) => (marked = v)}>Gelesenes ankreuzen</Switch></div>{/if}
</div>

{#each planYears() as year (year.from)}
  <section class="page">
    <header><h2>{year.label}</h2><span class="name">Die Bibel in zwei Jahren<Mark size={22} /></span></header>
    <div class="grid">
      {#each year.months as m (m.id)}
        <div class="m">
          <h3>{monthName(m.id)}</h3>
          <p>{m.theme}</p>
          <ol>
            {#each daysOf(m.id) as d (d.id)}
              <li><i>{#if marked && store.done.has(d.id)}<svg viewBox="0 0 10 10" aria-label="gelesen"><path d="M1.6 5.4 4 8 8.6 2" /></svg>{/if}</i><span class="d">{d.d}</span><span>{breaking(d.title)}</span></li>
            {/each}
          </ol>
        </div>
      {/each}
    </div>
    <p class="foot">Vom 16. bis zum Monatsende ist Zeit für eigenes Lesen und für das, was offen geblieben ist</p>
  </section>
{/each}

<style>
  .screen {
    max-width: 1100px;
    margin: 0 auto;
    padding: 14px 18px 0;
  }
  .head {
    margin: 10px 0 8px;
  }
  .begin {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
  }
  .begin > span {
    font-weight: 600;
  }
  .opt {
    max-width: 380px;
    margin-inline: -18px;
  }
  .page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 24px 18px 10px;
  }
  h2 {
    font-size: 30px;
    font-stretch: 84%;
    font-weight: 720;
    margin-bottom: 12px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 235px), 1fr));
    gap: 26px 24px;
  }
  h3 {
    font-size: 18px;
  }
  .m p,
  .foot {
    color: var(--soft);
    font-size: 15px;
    line-height: 1.3;
  }
  ol {
    margin-top: 7px;
  }
  li {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-size: 15.5px;
    line-height: 1.55;
  }
  .d {
    width: 1.35em;
    text-align: end;
    color: var(--soft);
    flex: none;
  }
  /* A tick is drawn, not a coloured field: browsers leave out backgrounds when they print. */
  i {
    position: relative;
    top: 1px;
    width: 12px;
    height: 12px;
    border: 1px solid var(--field);
    border-radius: 3px;
    flex: none;
  }
  i svg {
    position: absolute;
    inset: -3px -4px 0 0;
    width: 15px;
    height: 15px;
    fill: none;
    stroke: var(--accent-text);
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .name {
    display: none;
  }
  .foot {
    margin-top: 20px;
  }

  @media (max-width: 560px) {
    .head .btn {
      margin-inline-start: 0;
    }
  }

  @page {
    size: A4 portrait;
    margin: 11mm 12mm;
  }
  /*
   * Four months side by side, three below each other. Nothing here has a fixed height: a sheet takes about 250 of
   * the 275 mm, so browsers with larger margins of their own have room, and nothing can ever lie on top of the next sheet.
   */
  @media print {
    .screen {
      display: none;
    }
    .page {
      --ink: #000;
      --soft: #4a4a4a;
      --field: #6b6b6b;
      --accent-text: #000;
      color: #000;
      padding: 0;
      max-width: none;
      break-after: page;
    }
    .page:last-child {
      break-after: auto;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 4mm;
    }
    h2 {
      font-size: 21pt;
      line-height: 1.1;
      margin: 0;
    }
    .name {
      display: flex;
      align-items: center;
      gap: 2.5mm;
      font-size: 9.5pt;
      font-weight: 600;
    }
    /* The sheet is white, also when the app is dark. */
    .name :global(.front.front),
    .name :global(.back.back) {
      fill: #24272d;
    }
    .name :global(.cross.cross) {
      stroke: #fff;
    }
    .grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 5.5mm 5mm;
    }
    .m {
      break-inside: avoid;
      border-top: 0.35mm solid #000;
      padding-top: 1.6mm;
    }
    h3 {
      font-size: 11pt;
      line-height: 1.2;
    }
    .m p {
      font-size: 7.8pt;
    }
    ol {
      margin-top: 1.4mm;
    }
    li {
      font-size: 8.6pt;
      font-stretch: 90%;
      line-height: 4.35mm;
      gap: 1.2mm;
    }
    /* Room after it, or "1" and "1. Mose" read as one number. */
    .d {
      margin-inline-end: 1.3mm;
    }
    i {
      top: 0.35mm;
      width: 2.5mm;
      height: 2.5mm;
      border: 0.2mm solid var(--field);
      border-radius: 0.6mm;
    }
    i svg {
      inset: -0.8mm -0.9mm 0 0;
      width: 3.2mm;
      height: 3.2mm;
      stroke-width: 1.3;
    }
    .foot {
      font-size: 8.4pt;
      margin-top: 5mm;
    }
  }
</style>
