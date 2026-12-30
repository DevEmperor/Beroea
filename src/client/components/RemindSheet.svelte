<script lang="ts">
  import { closeSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { errorText } from '../lib/api.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Sheet from './Sheet.svelte';
  import Wheel from './Wheel.svelte';

  /** When the daily reminder comes. They go out every quarter of an hour, so there are no minutes in between. */
  const two = (n: number) => String(n).padStart(2, '0');
  const HOURS = Array.from({ length: 24 }, (_, i) => two(i));
  const MINUTES = ['00', '15', '30', '45'];
  const [h, m] = store.me!.notify.remindAt.split(':').map(Number);
  let hour = $state(HOURS[h] ?? '07');
  let minute = $state(MINUTES[Math.floor((m || 0) / 15)] ?? '00');

  function save() {
    store.setMe({ notify: { remindAt: `${hour}:${minute}`, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }).catch((e) => toast(errorText(e)));
    closeSheet();
  }
</script>

<Sheet title="Uhrzeit der Erinnerung">
  <div class="clock">
    <Wheel label="Stunden" values={HOURS} bind:value={hour} />
    <b aria-hidden="true">:</b>
    <Wheel label="Minuten" values={MINUTES} bind:value={minute} />
    <span aria-hidden="true">Uhr</span>
  </div>
  <button class="btn main wide" onclick={save}>Übernehmen</button>
</Sheet>

<style>
  .clock {
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 2px;
    margin-bottom: 18px;
  }
  /* The row that counts */
  .clock::before {
    content: '';
    position: absolute;
    inset: calc(50% - 24px) 0;
    border-radius: 14px;
    background: var(--hush);
  }
  .clock > :global(*) {
    position: relative;
  }
  b {
    font-size: 29px;
    font-weight: 620;
    padding-bottom: 4px;
  }
  span {
    width: 0;
    color: var(--soft);
    white-space: nowrap;
  }
</style>
