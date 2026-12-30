<script lang="ts" generics="P extends Record<string, unknown>">
  import type { LazyPart } from '../lib/lazy.svelte.ts';
  import Broken from './Broken.svelte';

  /**
   * Shows a part from lib/lazy. `quiet`: nothing at all until it is there, for a sheet or something beside the
   * point. `onfail` hears when it cannot be loaded.
   */
  let { of, props, quiet = false, onfail }: { of: LazyPart<P>; props: P; quiet?: boolean; onfail?: () => void } = $props();
  $effect(() => of.ask());
  $effect(() => {
    if (of.failed) onfail?.();
  });
</script>

{#if of.view}
  <of.view {...props} />
{:else if !quiet}
  {#if of.failed}<Broken reset={() => of.ask()} />{:else}<div class="ghost" aria-hidden="true"></div>{/if}
{/if}

<style>
  .ghost {
    height: 320px;
    border-radius: 20px;
  }
</style>
