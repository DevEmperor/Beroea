<script lang="ts">
  import type { Snippet } from 'svelte';

  /** A setting that is on or off, with its whole line as the target. */
  let { on, change, disabled = false, hint = '', children }: { on: boolean; change: (on: boolean) => void; disabled?: boolean; hint?: string; children: Snippet } = $props();
</script>

<label class={['set', { disabled }]}>
  <span>{@render children()}{#if hint}<small>{hint}</small>{/if}</span>
  <input
    type="checkbox"
    role="switch"
    checked={on}
    {disabled}
    onchange={(e) => {
      change(e.currentTarget.checked);
      // The setting decides, not the click: a refused change jumps back.
      queueMicrotask(() => (e.currentTarget ? (e.currentTarget.checked = on) : undefined));
    }}
  />
</label>

<style>
  .disabled {
    opacity: 0.55;
    cursor: default;
  }
  input {
    appearance: none;
    -webkit-appearance: none;
    width: 52px;
    height: 32px;
    border-radius: 99px;
    background: var(--field);
    position: relative;
    flex: none;
    margin: 0;
    cursor: inherit;
    transition: background-color 0.24s;
  }
  input:focus-visible {
    border-radius: 99px;
  }
  /* The knob is stretched while it slides and lands round. */
  input::before {
    content: '';
    position: absolute;
    top: 4px;
    left: 4px;
    width: 24px;
    height: 24px;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.28);
    transition:
      transform 0.36s var(--spring),
      width 0.2s var(--out);
  }
  label:not(.disabled):active input::before {
    width: 30px;
  }
  input:checked {
    background: var(--accent-shape);
  }
  input:checked::before {
    transform: translateX(20px);
  }
  label:not(.disabled):active input:checked::before {
    transform: translateX(14px);
  }
</style>
