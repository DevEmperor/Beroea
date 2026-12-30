<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';

  /** A link to pass on, with a button that copies it. */
  let { text, label }: { text: string; label: string } = $props();
  let input: HTMLInputElement;
  let copied = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      input.select();
      document.execCommand('copy');
    }
    copied = true;
    setTimeout(() => (copied = false), 2200);
  }
</script>

<div class="copy">
  <input type="text" readonly value={text} bind:this={input} aria-label={label} onfocus={(e) => e.currentTarget.select()} />
  <button class="btn" onclick={copy}>{#if copied}<Check />Kopiert{:else}<Copy />Kopieren{/if}</button>
</div>

<style>
  .copy {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  input {
    flex: 1 1 200px;
    text-overflow: ellipsis;
  }
  .btn {
    flex: 1 0 auto;
    min-width: 146px;
  }
</style>
