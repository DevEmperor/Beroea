<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { errorText } from '../lib/api.ts';
  import type { CodeRequest } from '../lib/code.svelte.ts';

  /**
   * The six digits from the e-mail. With `go` they are used as soon as they are complete, otherwise
   * `children` holds the button for it.
   */
  let { request, go, code = $bindable(''), wrong = $bindable(''), busy = false, back, children }: {
    request: CodeRequest;
    go?: () => void;
    code?: string;
    wrong?: string;
    busy?: boolean;
    /** To another address. */
    back?: () => void;
    children: Snippet;
  } = $props();
  let input: HTMLInputElement;
  let note = $state('');
  let sending = $state(false);

  onMount(() => input.focus());

  /** Only digits, in two groups. A whole sentence from the e-mail may be pasted, too. */
  function typed() {
    const digits = input.value.replace(/\D/g, '').slice(0, 6);
    const other = digits !== code;
    // The place of the cursor counts in digits, the gap is set anew.
    const at = input.value.slice(0, input.selectionStart ?? 9).replace(/\D/g, '').length;
    code = digits;
    input.value = shown(digits);
    input.setSelectionRange(at + (at > 3 ? 1 : 0), at + (at > 3 ? 1 : 0));
    wrong = '';
    note = '';
    if (other && digits.length === 6) go?.();
  }
  const shown = (digits: string) => (digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits);

  // After a wrong code everything is marked, so the next one simply replaces it.
  $effect(() => {
    if (wrong && !busy) {
      input.focus();
      input.select();
    }
  });

  async function again() {
    if (sending) return;
    sending = true;
    wrong = '';
    note = '';
    try {
      note = (await request.send()) ? 'Ein neuer Code ist unterwegs' : 'Der letzte Code ist gerade erst unterwegs, warte noch einen Moment';
    } catch (e) {
      wrong = errorText(e);
    } finally {
      sending = false;
    }
  }
</script>

<p>Wir haben einen Code an <b>{request.email}</b> geschickt. Er gilt 15 Minuten. Sieh auch im Spam-Ordner nach.</p>
<label class="field">
  <span>Code aus der E-Mail</span>
  <input bind:this={input} type="text" value={shown(code)} oninput={typed} inputmode="numeric" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" required placeholder="000 000" />
</label>
<p class="wrong" role="alert">{wrong}</p>
<p class="hint" role="status">{note}</p>
{@render children()}
<div class="other">
  <button type="button" class="link" onclick={again}>Noch einmal schicken</button>
  {#if back}<button type="button" class="link" onclick={back}>Andere Adresse</button>{/if}
</div>

<style>
  b {
    overflow-wrap: anywhere;
  }
  .field {
    margin-top: 18px;
  }
  input {
    height: 64px;
    font-size: 30px;
    font-weight: 640;
    letter-spacing: 0.1em;
    text-align: center;
  }
  input::placeholder {
    color: var(--line);
    opacity: 1;
  }
  .hint {
    margin: 2px 0 14px;
  }
  .hint:empty {
    display: none;
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 20px;
    margin-top: 12px;
  }
</style>
