<script lang="ts">
  import { navigate } from '../lib/router.svelte.ts';

  /** For the app on the home screen of an iPhone: links open in Safari there, so one can be pasted here. */
  let text = $state('');
  let wrong = $state('');
  function open(e: SubmitEvent) {
    e.preventDefault();
    const code = /([A-Za-z0-9]{16,32})\/?\s*$/.exec(text)?.[1];
    if (!code) return void (wrong = 'Das ist kein Einladungslink');
    wrong = '';
    navigate(`/einladung/${code}`);
  }
</script>

<form onsubmit={open}>
  <label class="field"><span>Du hast einen Einladungslink bekommen?</span><input type="text" bind:value={text} placeholder="Link hier einfügen" autocomplete="off" autocapitalize="none" spellcheck="false" /></label>
  <p class="wrong" role="alert">{wrong}</p>
  {#if text.trim()}<button class="btn tight">Einladung öffnen</button>{/if}
</form>

<style>
  form {
    margin-top: 34px;
    max-width: 480px;
  }
</style>
