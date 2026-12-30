<script lang="ts">
  import { daysOf } from '../../shared/plan.ts';

  /** One month of someone's plan: 15 fields, one for each reading. */
  let { month, days, color, due }: { month: number; days: Set<number>; color?: string; due?: number } = $props();
  let list = $derived(month >= 0 && month < 24 ? daysOf(month) : []);
  let read = $derived(list.filter((d) => days.has(d.id)).length);
</script>

<div class="cells" role="img" aria-label="{read} von 15 Lesungen" style:--shape={color}>
  {#each { length: 15 }, i}<i class={{ on: list[i] && days.has(list[i].id), due: due !== undefined && list[i]?.id === due }}></i>{/each}
</div>

<style>
  .cells {
    display: grid;
    grid-template-columns: repeat(15, 1fr);
    gap: 3px;
  }
  i {
    height: 9px;
    border-radius: 3px;
    background: var(--line);
    transition: background-color 0.35s;
  }
  .on {
    background: var(--shape, var(--accent-shape));
  }
  .due:not(.on) {
    background: none;
    box-shadow: inset 0 0 0 1.6px var(--shape, var(--accent-text));
  }
</style>
