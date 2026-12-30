<script lang="ts">
  import { BIBLESERVER, TOOLS, YOUVERSION, isPartial, type Tool } from '../lib/bible.ts';
  import Select from './Select.svelte';

  /** What someone reads with, and in which translation. `steady`: as high for a Bible on paper as for the others. */
  let { value, change, steady = false }: { value: Tool; change: (v: Partial<Tool>) => void; steady?: boolean } = $props();
</script>

<div class="pad">
  <div class="opts" role="radiogroup" aria-label="Womit du liest">
    {#each Object.entries(TOOLS) as [id, t] (id)}
      <button role="radio" aria-checked={value.tool === id} onclick={() => change({ tool: id as Tool['tool'] })}><span>{t.name}<small>{t.hint}</small></span></button>
    {/each}
  </div>
</div>
{#if value.tool === 'bibleserver'}
  <div class="set choose"><span>Übersetzung{#if isPartial(value)}<small>Was es darin noch nicht gibt, öffnet sich in Luther 2017</small>{/if}</span>
    <Select label="Übersetzung" options={Object.entries(BIBLESERVER).map(([value, label]) => ({ value, label }))} value={value.bibleserver} change={(bibleserver) => change({ bibleserver })} /></div>
{:else if value.tool === 'youversion'}
  <div class="set choose"><span>Übersetzung{#if isPartial(value)}<small>Was es darin noch nicht gibt, öffnet sich in Hoffnung für alle</small>{/if}</span>
    <Select label="Übersetzung" options={Object.entries(YOUVERSION).map(([value, n]) => ({ value, label: n[1] }))} value={value.youversion} change={(youversion) => change({ youversion })} /></div>
{:else if steady}<div class="set blank"></div>{/if}

<style>
  /* As high as the line with a field in it. */
  .blank {
    min-height: 63px;
  }
</style>
