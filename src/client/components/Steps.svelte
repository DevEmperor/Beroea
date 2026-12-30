<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import X from '@lucide/svelte/icons/x';
  import { today } from '../lib/clock.svelte.ts';
  import { openInstall, push } from '../lib/push.svelte.ts';
  import { navigate, openSheet } from '../lib/router.svelte.ts';
  import { monthLabel, monthName, planStart } from '../lib/schedule.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  /** The first steps, until all are done or put away. */
  interface Step {
    id: string;
    text: string;
    hint: string;
    done: boolean;
    run: () => void;
  }
  const has = (h: string) => store.prefs.hints.includes(h);
  let steps = $derived.by((): Step[] => {
    const group = store.groups[0];
    const all: (Step | false)[] = [
      !store.me!.emailVerified && {
        id: 'mail',
        text: 'E-Mail-Adresse bestätigen',
        hint: 'Der Link ist unterwegs, sieh auch im Spam-Ordner nach',
        done: false,
        run: () => openSheet({ kind: 'confirm' }),
      },
      { id: 'start', text: 'Festlegen, wann dein Plan beginnt', hint: `Im Moment beginnt er im ${monthLabel(planStart())}`, done: has('start') || store.done.size > 0, run: () => navigate('/settings#plan') },
      { id: 'tool', text: 'Aussuchen, womit du liest', hint: 'Bibleserver, YouVersion oder deine eigene Bibel', done: has('tool'), run: () => navigate('/settings#reading') },
      {
        id: 'group',
        text: group ? 'Freunde einladen' : 'Eine Gruppe anlegen',
        hint: group ? 'Schick ihnen den Link zu deiner Gruppe' : 'Dann seht ihr, wer gerade liest und wie weit ihr seid',
        done: store.mates.length > 0,
        run: () => openSheet(group ? { kind: 'invite', group: group.id } : { kind: 'new-group' }),
      },
      push.status !== 'unsupported' && {
        id: 'push',
        text: 'Mitteilungen einschalten',
        hint: 'Damit du merkst, wenn jemand zu lesen beginnt',
        done: push.status === 'on',
        run: () => (push.status === 'home-screen' ? openInstall() : navigate('/settings#notifications')),
      },
      { id: 'first', text: 'Die erste Lesung abhaken', hint: today().month < 0 ? `Ab dem 1. ${monthName(0)}, oder wenn du magst schon vorher` : 'Tippe auf „Gelesen“, wenn du fertig bist', done: store.done.size > 0, run: () => scrollTo({ top: 0, behavior: 'smooth' }) },
    ];
    return all.filter((s) => s !== false);
  });
  let left = $derived(steps.filter((s) => !s.done).length);
</script>

{#if left && !has('steps-away')}
  <section class="card">
    <header>
      <h2>Zum Einstieg</h2>
      <button class="icon away" aria-label="Nicht mehr zeigen" onclick={() => store.setPrefs({ hints: [...store.prefs.hints, 'steps-away'] })}><X /></button>
    </header>
    <ul>
      {#each steps as s (s.id)}
        <li class={{ done: s.done }}>
          <button class="set" disabled={s.done} onclick={s.run}>
            <span class="words">{s.text}{#if !s.done}<small>{s.hint}</small>{/if}</span>
            {#if s.done}<span class="ok" aria-label="erledigt"><Check /></span>{:else}<ChevronRight />{/if}
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  header {
    align-items: center;
  }
  .away {
    margin: -8px -10px -8px auto;
  }
  li:first-child .set {
    border-top: 0;
  }
  .done .set {
    min-height: 48px;
    cursor: default;
  }
  .done .words {
    color: var(--soft);
  }
  .ok {
    color: var(--good);
    display: grid;
  }
</style>
