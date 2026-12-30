<script lang="ts">
  import { DAYS } from '../../shared/plan.ts';
  import { unpackDays } from '../../shared/types.ts';
  import { api, errorText } from '../lib/api.ts';
  import { clock } from '../lib/clock.svelte.ts';
  import { when } from '../lib/format.ts';
  import { closeSheet } from '../lib/router.svelte.ts';
  import { dueFor, readingOf, store, todayOf } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Avatar from './Avatar.svelte';
  import DayRow from './DayRow.svelte';
  import Hold from './Hold.svelte';
  import Sheet from './Sheet.svelte';
  import TwoYears from './TwoYears.svelte';

  let { id, user }: { id: string; user: string } = $props();
  let group = $derived(store.groups.find((g) => g.id === id));
  let m = $derived(group?.members.find((x) => x.id === user));
  let self = $derived(user === store.me?.id);
  let days = $derived(self ? store.done : unpackDays(m?.bits ?? ''));
  let chapters = $derived([...days].reduce((n, d) => n + DAYS[d].chapters.length, 0));
  let due = $derived(m ? dueFor(m.startMonth, todayOf(m).due) : 0);
  let reading = $derived(m ? readingOf(m) : null);
  $effect(() => {
    if (!m) closeSheet();
  });

  let busy = false;
  async function run(method: string, message: string) {
    if (busy) return;
    busy = true;
    try {
      await api(`groups/${id}/members/${user}`, { method });
      closeSheet();
      toast(message);
      await store.refresh();
    } catch (e) {
      toast(errorText(e));
    } finally {
      busy = false;
    }
  }
</script>

{#if m && group}
  <Sheet title={self ? 'Du' : m.name}>
    {#snippet lead()}<span class="face"><Avatar name={m.name} color={m.color} picture={m.picture} live={!!reading} size={72} /></span>{/snippet}
    {#snippet sub()}{m.role === 'owner' ? 'Verwaltet die Gruppe' : `Dabei seit ${new Date(m.joined).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}`}{/snippet}
    {#if m.share || self}
      <dl>
        <div><dt>Kapitel gelesen</dt><dd>{chapters} von 1189</dd></div>
        <div><dt>Bisher vorgesehene Lesungen</dt><dd>{Math.min(days.size, due)} von {due}</dd></div>
        {#if m.last}<div><dt>Zuletzt gelesen</dt><dd>{when(m.last, clock.real)}</dd></div>{/if}
        {#if m.quiz[1]}<div><dt>Quiz</dt><dd>{m.quiz[0]} von {m.quiz[1]} richtig</dd></div>{/if}
      </dl>
      <div class="way"><TwoYears {days} start={m.start ?? undefined} color={m.color} skipped={m.startMonth} /></div>
      {#if reading && reading.day !== null && !self}
        <h3>Liest gerade</h3>
        <ul class="now"><DayRow day={DAYS[reading.day]} show="month" /></ul>
      {/if}
    {:else}
      <p class="soft">{m.name} zeigt den Fortschritt nicht</p>
    {/if}
    {#if group.role === 'owner' && !self}
      <div class="end">
        <Hold done={() => run('POST', `${m.name} verwaltet jetzt die Gruppe`)}>Die Gruppe übergeben</Hold>
        <Hold done={() => run('DELETE', `${m.name} ist nicht mehr in der Gruppe`)}>Aus der Gruppe nehmen</Hold>
      </div>
    {/if}
  </Sheet>
{/if}

<style>
  .face {
    padding: 4px 6px 8px 0;
  }
  .way {
    margin-top: 12px;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 11px 0;
    border-top: 1px solid var(--line);
  }
  dl div:first-child {
    border-top: 0;
  }
  dd {
    font-weight: 620;
    text-align: end;
  }
  .now {
    margin-inline: -15px -16px;
  }
  .now :global(li) {
    background: none;
  }
  .end {
    margin-top: 20px;
  }
</style>
