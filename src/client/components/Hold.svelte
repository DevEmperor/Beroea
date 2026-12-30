<script lang="ts">
  import type { Snippet } from 'svelte';
  import { motion } from '../lib/device.svelte.ts';

  /** For what cannot be undone: the button fills while it is held and drains when let go too early. */
  let { done, disabled = false, children }: { done: () => void; disabled?: boolean; children: Snippet } = $props();
  const TIME = 1100;
  let holding = $state(false);
  let hint = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function down() {
    if (disabled || holding) return;
    // The hint stays: if it went away now, the button would move from under the finger.
    holding = true;
    timer = setTimeout(() => {
      holding = false;
      done();
    }, TIME);
  }
  function up() {
    if (!holding) return;
    clearTimeout(timer);
    holding = false;
    hint = true;
  }
</script>

<button
  class={['btn hold', { holding, calm: !motion() }]}
  {disabled}
  style:--time="{TIME}ms"
  onpointerdown={(e) => e.button === 0 && down()}
  onpointerup={up}
  onpointerleave={up}
  onpointercancel={up}
  onkeydown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && (e.preventDefault(), down())}
  onkeyup={(e) => (e.key === ' ' || e.key === 'Enter') && up()}
  oncontextmenu={(e) => e.preventDefault()}
>
  <span>{@render children()}</span>
</button>
<p class="hint" role="status">{hint ? 'Halte die Taste gedrückt, bis sie voll ist' : ''}</p>

<style>
  .hold {
    position: relative;
    overflow: hidden;
    width: 100%;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    color: var(--accent-text);
    border-color: var(--field);
  }
  .hold::before,
  .hold::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--accent);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.35s var(--out);
  }
  .hold::after {
    display: none;
  }
  .holding::before {
    transform: none;
    transition: transform var(--time) linear;
  }
  .calm.holding::before {
    transform: none;
    opacity: 0.35;
  }
  span {
    position: relative;
    z-index: 1;
    transition: color 0.2s;
  }
  .holding:not(.calm) span {
    color: var(--on-accent);
    transition: color 0.5s 0.3s;
  }
  .hint {
    text-align: center;
    margin: 6px 0 12px;
  }
  .hint:empty {
    margin: 0 0 10px;
  }
</style>
