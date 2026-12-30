<script lang="ts">
  import type { Tool } from '../lib/bible.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Sheet from './Sheet.svelte';
  import ToolChoice from './ToolChoice.svelte';

  /** The same question as in the settings. It counts as answered with the button, also when nothing was changed. */
  const { tool, bibleserver, youversion } = store.prefs;
  let value = $state<Tool>({ tool, bibleserver, youversion });

  function save() {
    store.setPrefs($state.snapshot(value), 'tool');
    closeSheet();
  }
</script>

<Sheet title="Womit möchtest du lesen?">
  <div class="choice"><ToolChoice {value} change={(v) => Object.assign(value, v)} steady /></div>
  <button class="btn main wide" onclick={save}>Übernehmen</button>
</Sheet>

<style>
  .choice {
    margin-bottom: 10px;
  }
  .choice > :global(.pad) {
    padding: 0 0 8px;
  }
  .choice > :global(.set) {
    border-top-color: transparent;
  }
</style>
