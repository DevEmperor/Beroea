<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { DAYS, MONTH_NAMES, monthFrom, monthNumber } from '../../shared/plan.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { monthLabel, startChoices } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Sheet from './Sheet.svelte';
  import Switch from './Switch.svelte';

  /** When the plan begins. Whoever keeps the suggested month has answered as well. */
  const before = { start: store.prefs.start, all: store.prefs.startMonth === 0 };
  const choices = startChoices(before.start);
  const years = [...new Set(choices.map((n) => monthFrom(n).year))];
  let start = $state(before.start);
  /** For a beginning in the past: the months since then count as open. */
  let all = $state(before.all);
  let shown = $state(years.indexOf(monthFrom(before.start).year));

  let now = $derived(monthNumber(today().year, today().m));
  let past = $derived(start < now);
  let first = $derived(MONTH_NAMES[monthFrom(start).m - 1]);

  function save() {
    if (start === before.start && all === before.all) store.note('start');
    else store.setStart(start, past && !all);
    closeSheet();
  }
</script>

<Sheet title="Wann soll dein Plan beginnen?">
  {#snippet sub()}Er dauert zwei Jahre, bis {monthLabel(start + 23)}{/snippet}
  <div class="year">
    <button class="icon" aria-label="Ein Jahr zurück" disabled={shown === 0} onclick={() => shown--}><ChevronLeft /></button>
    <h3 aria-live="polite">{years[shown]}</h3>
    <button class="icon" aria-label="Ein Jahr weiter" disabled={shown === years.length - 1} onclick={() => shown++}><ChevronRight /></button>
  </div>
  <div class="months" role="radiogroup" aria-label="Monate {years[shown]}">
    {#each MONTH_NAMES as name, i (name)}
      {const n = $derived(monthNumber(years[shown], i + 1))}
      <button role="radio" aria-checked={n === start} aria-label={monthLabel(n)} disabled={!choices.includes(n)} onclick={() => (start = n)}>{name.slice(0, 3)}</button>
    {/each}
  </div>
  <!-- One lies on the other, so the months stay where they are under the finger. -->
  <div class="then">
    <p class={{ away: past }}>Die erste Lesung ist <span class="nb">{DAYS[0].title}</span> am <span class="nb">1. {first}</span></p>
    <div class={{ away: !past }}>
      <Switch on={all} change={(v) => (all = v)} hint={all ? 'Sie stehen dann unter „Noch offen“' : `Offenes zählt erst ab ${MONTH_NAMES[today().m - 1]}`}>Vergangene Monate nachholen</Switch>
    </div>
  </div>
  <button class="btn main wide" onclick={save}>Im {monthLabel(start)} beginnen</button>
</Sheet>

<style>
  .year {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-inline: -8px;
  }
  .year h3 {
    margin: 0;
    font-size: 19px;
  }
  .icon:disabled {
    opacity: 0.3;
  }
  .months {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 6px;
  }
  .months button {
    min-height: 48px;
    text-align: center;
    border: 1.5px solid var(--line);
    border-radius: 13px;
    transition:
      background-color 0.2s,
      border-color 0.2s,
      color 0.2s;
  }
  .months button:disabled {
    border-color: transparent;
    color: var(--soft);
    opacity: 0.5;
  }
  .months [aria-checked='true'] {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
    font-weight: 650;
  }
  @media (hover: hover) {
    .months button:not(:disabled, [aria-checked='true']):hover {
      border-color: var(--field);
    }
  }
  .then {
    display: grid;
    align-items: center;
    margin: 10px 0 12px;
  }
  .then > * {
    grid-area: 1 / 1;
    transition: opacity 0.2s;
  }
  .then p {
    color: var(--soft);
  }
  .away {
    visibility: hidden;
    opacity: 0;
  }
</style>
