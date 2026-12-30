<script lang="ts">
  let { on, label, change }: { on: boolean; label: string; change: (on: boolean) => void } = $props();
  let popped = $state(false);
</script>

<button
  class={['tick', { popped }]}
  role="checkbox"
  aria-checked={on}
  aria-label="{label} gelesen"
  onclick={() => {
    popped = !on;
    change(!on);
  }}
  onanimationend={() => (popped = false)}
>
  <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.600 4.600L19.500 7" /></svg></span>
</button>

<style>
  .tick {
    width: 56px;
    height: 54px;
    display: grid;
    place-items: center;
    flex: none;
  }
  span {
    width: 27px;
    height: 27px;
    border-radius: 9px;
    border: 1.8px solid var(--field);
    display: grid;
    place-items: center;
    transition:
      background-color 0.2s,
      border-color 0.2s,
      transform 0.25s var(--out);
  }
  .tick:active span {
    transform: scale(0.88);
  }
  svg {
    width: 19px;
    height: 19px;
    stroke: var(--on-accent);
    stroke-width: 3;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 24;
    stroke-dashoffset: 24;
    transition: stroke-dashoffset 0.28s 0.05s var(--out);
  }
  .tick[aria-checked='true'] span {
    background: var(--accent);
    border-color: var(--accent);
  }
  .tick[aria-checked='true'] svg {
    stroke-dashoffset: 0;
  }
  .popped span {
    animation: pop 0.42s var(--spring);
  }
  @keyframes pop {
    40% {
      transform: scale(1.2);
    }
  }
  @media (hover: hover) {
    .tick:hover span {
      border-color: var(--accent-text);
    }
  }
</style>
