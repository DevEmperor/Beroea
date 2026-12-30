<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Printer from '@lucide/svelte/icons/printer';
  import { daysOf } from '../../shared/plan.ts';
  import Switch from '../components/Switch.svelte';
  import { back } from '../lib/router.svelte.ts';
  import { monthLabel, monthName, planStart, planYears, setPlanStart, startChoices } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  /** The whole plan on two sheets of A4, one for each year. */
  let marked = $state(true);
</script>

<div class="screen">
  <button class="link" onclick={() => back('/')}><ArrowLeft />Zurück</button>
  <div class="head">
    <h1 tabindex="-1">Die Bibel in zwei Jahren</h1>
    <button class="btn main end" onclick={() => print()}><Printer />Drucken</button>
  </div>
  <p class="soft">Der ganze Plan auf zwei Seiten. Im Druckfenster kannst du ihn auch als PDF speichern.</p>
  {#if store.phase === 'guest'}
    <label class="begin"><span>Beginnt im</span>
      <select value={planStart()} onchange={(e) => setPlanStart(Number(e.currentTarget.value))}>
        {#each startChoices(planStart()) as n (n)}<option value={n}>{monthLabel(n)}</option>{/each}
      </select></label>
  {/if}
  {#if store.done.size}<div class="opt"><Switch on={marked} change={(v) => (marked = v)}>Gelesenes ankreuzen</Switch></div>{/if}
</div>

{#each planYears() as year (year.from)}
  <section class="page">
    <h2>{year.label}</h2>
    <div class="grid">
      {#each year.months as m (m.id)}
        <div class="m">
          <h3>{monthName(m.id)}</h3>
          <p>{m.theme}</p>
          <ol>
            {#each daysOf(m.id) as d (d.id)}<li><i class={{ x: marked && store.done.has(d.id) }}></i><span>{d.d}</span>{d.title}</li>{/each}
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
    font-weight: 600;
  }
  .begin select {
    width: auto;
    font-weight: 400;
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
  li span {
    width: 1.35em;
    text-align: end;
    color: var(--soft);
    flex: none;
  }
  i {
    width: 11px;
    height: 11px;
    border: 1px solid var(--field);
    border-radius: 3px;
    flex: none;
    align-self: center;
  }
  i.x {
    background: var(--accent-shape);
    border-color: var(--accent-shape);
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .foot {
    margin-top: 20px;
  }

  @page {
    size: A4 portrait;
    margin: 11mm 12mm;
  }
  @media print {
    .screen {
      display: none;
    }
    .page {
      padding: 0;
      max-width: none;
      break-after: page;
      height: 272mm;
      display: flex;
      flex-direction: column;
      color: #000;
    }
    .page:last-child {
      break-after: auto;
    }
    h2 {
      font-size: 20pt;
      margin-bottom: 3mm;
    }
    .grid {
      grid-template-columns: repeat(3, 1fr);
      gap: 4mm 7mm;
      flex: 1;
      align-content: space-between;
    }
    h3 {
      font-size: 10.5pt;
    }
    .m p {
      font-size: 7.5pt;
      color: #444;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    ol {
      margin-top: 1mm;
    }
    li {
      font-size: 8pt;
      line-height: 1.36;
      gap: 1.6mm;
      white-space: nowrap;
    }
    li span {
      color: #444;
    }
    i {
      width: 2.2mm;
      height: 2.2mm;
      border: 0.25mm solid #555;
      border-radius: 0.5mm;
    }
    .foot {
      font-size: 8pt;
      color: #444;
      margin-top: 3mm;
    }
  }
</style>
