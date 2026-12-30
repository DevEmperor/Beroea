<script lang="ts">
  import { errorText } from '../lib/api.ts';
  import { disablePush, enablePush, openInstall, push, testPush } from '../lib/push.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Select from './Select.svelte';
  import Switch from './Switch.svelte';

  /** Every quarter of an hour, four to a line: a line is an hour. */
  const TIMES = Array.from({ length: 96 }, (_, i) => {
    const value = `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;
    return { value, label: `${value} Uhr`, short: value };
  });

  let n = $derived(store.me!.notify);
  const set = (notify: Partial<typeof n>) => store.setMe({ notify: { ...notify, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }).catch((e) => toast(errorText(e)));

  async function turn(on: boolean) {
    try {
      if (!on) return await disablePush();
      if (await enablePush()) {
        void set({});
        await testPush();
      }
    } catch (e) {
      toast(errorText(e));
    }
  }
</script>

{#if push.status === 'unsupported'}
  <p class="pad soft">Dieser Browser kann keine Mitteilungen anzeigen. Auf deinem Smartphone geht es.</p>
{:else if push.status === 'home-screen'}
  <button class="set" onclick={() => openInstall()}>
    <span>Mitteilungen auf dem iPhone<small>Dafür muss Beröa auf dem Startbildschirm liegen. Hier steht, wie das geht.</small></span>
  </button>
{:else}
  <Switch
    on={push.status === 'on'}
    disabled={push.busy || push.status === 'blocked'}
    change={turn}
    hint={push.status === 'blocked' ? 'Du hast sie im Browser gesperrt. Erlaube sie dort wieder in den Einstellungen zu dieser Seite.' : 'Gilt für diesen Browser, auf jedem Gerät einzeln'}>Mitteilungen auf diesem Gerät</Switch
  >
{/if}
<Switch on={n.start === 1} change={(v) => set({ start: v ? 1 : 0 })} hint="Höchstens einmal am Tag je Person">Jemand beginnt zu lesen</Switch>
<Switch on={n.done === 1} change={(v) => set({ done: v ? 1 : 0 })}>Jemand hat fertig gelesen</Switch>
<Switch on={n.remind === 1} change={(v) => set({ remind: v ? 1 : 0 })} hint="Vom 1. bis zum 15., wenn du noch nicht gelesen hast">Tägliche Erinnerung</Switch>
{#if n.remind}
  <div class="set choose"><span>Uhrzeit der Erinnerung</span><Select label="Uhrzeit der Erinnerung" columns={4} options={TIMES} value={n.remindAt} shown="{n.remindAt} Uhr" change={(remindAt) => set({ remindAt })} /></div>
{/if}
