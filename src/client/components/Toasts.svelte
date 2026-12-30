<script lang="ts">
  import { dismiss, toasts } from '../lib/toasts.svelte.ts';

  // A popover lies in the top layer, so messages are seen above an open sheet as well.
  let box = $state<HTMLDivElement>();
  $effect(() => {
    if (!box?.showPopover) return;
    if (toasts.length) {
      // Again on top of whatever was opened meanwhile.
      if (box.matches(':popover-open')) box.hidePopover();
      box.showPopover();
    } else if (box.matches(':popover-open')) box.hidePopover();
  });
  let shown = $derived(toasts.filter((t) => !t.leaving));
  const depth = (id: number) => {
    const i = shown.findIndex((t) => t.id === id);
    return i < 0 ? 0 : shown.length - 1 - i;
  };
</script>

<div class="toasts" popover="manual" bind:this={box} role="status">
  {#each toasts as t (t.id)}
    <div class={['toast', { leaving: t.leaving, behind: depth(t.id) > 0 }]} style:--depth={depth(t.id)}>
      <span>{t.text}</span>
      {#if t.action}
        <button
          onclick={() => {
            t.action!.run();
            dismiss(t.id);
          }}>{t.action.label}</button
        >
      {/if}
    </div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    inset: auto 0 calc(86px + var(--safe-b));
    width: auto;
    height: auto;
    margin: 0;
    padding: 0 14px;
    border: 0;
    background: none;
    overflow: visible;
    color: inherit;
    pointer-events: none;
  }
  .toasts:popover-open {
    display: grid;
    justify-items: center;
    align-items: end;
  }
  /* The newest lies on top, older ones shrink behind it. */
  .toast {
    grid-area: 1 / 1;
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 460px;
    min-height: 50px;
    padding: 8px 18px;
    border-radius: 16px;
    background: var(--ink);
    color: var(--ground);
    line-height: 1.3;
    box-shadow: var(--float);
    pointer-events: auto;
    transform: translateY(calc(var(--depth) * -10px)) scale(calc(1 - var(--depth) * 0.06));
    opacity: calc(1 - var(--depth) * 0.3);
    transition:
      transform 0.4s var(--spring),
      opacity 0.25s;
    animation: rise 0.42s var(--spring);
  }
  .behind {
    pointer-events: none;
  }
  .leaving {
    opacity: 0;
    transform: translateY(14px) scale(0.97);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(26px) scale(0.96);
    }
  }
  .toast:has(button) {
    padding-inline-end: 6px;
  }
  button {
    font-weight: 650;
    min-height: 40px;
    padding: 0 13px;
    border-radius: 11px;
    white-space: nowrap;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
  }
  button:focus-visible {
    outline-color: currentColor;
  }
  @media (min-width: 900px) {
    .toasts {
      bottom: 28px;
    }
  }
</style>
