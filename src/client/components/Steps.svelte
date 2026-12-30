<script lang="ts">
  import Bell from '@lucide/svelte/icons/bell';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import BookmarkCheck from '@lucide/svelte/icons/bookmark-check';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import Check from '@lucide/svelte/icons/check';
  import Mail from '@lucide/svelte/icons/mail';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import Users from '@lucide/svelte/icons/users';
  import X from '@lucide/svelte/icons/x';
  import { DAYS } from '../../shared/plan.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { openInstall, push, turnPush } from '../lib/push.svelte.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { monthLabel, monthName, planStart } from '../lib/schedule.svelte.ts';
  import { nextReading, store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';

  /**
   * The first steps as stations on a way, until all are done or put away. Only one of them is explained at a
   * time. Each is answered right here in a sheet. An answer counts even when everything stays as suggested.
   */
  interface Step {
    id: string;
    icon: typeof Mail;
    text: string;
    hint: string;
    /** On the button. */
    go: string;
    done: boolean;
    busy?: boolean;
    run: () => void;
  }
  const has = (h: string) => store.prefs.hints.includes(h);

  /** The browser asks by itself. Where it may not ask any more, only its own settings help. */
  async function notifications() {
    if (push.status === 'home-screen') return openInstall();
    await turnPush(true);
    if (push.status === 'blocked') toast('Dein Browser lässt keine Mitteilungen zu. In den Einstellungen steht, wie du das änderst.');
  }
  // Turned on once is enough: another device does not bring the step back.
  $effect(() => {
    if (push.status === 'on') store.note('push');
  });

  let steps = $derived.by((): Step[] => {
    const group = store.groups[0];
    const all: (Step | false)[] = [
      {
        id: 'mail',
        icon: Mail,
        text: 'E-Mail-Adresse bestätigen',
        hint: 'Der Link ist unterwegs, sieh auch im Spam-Ordner nach',
        go: 'Nichts angekommen?',
        done: store.me!.emailVerified,
        run: () => openSheet({ kind: 'confirm' }),
      },
      {
        id: 'start',
        icon: CalendarDays,
        text: 'Wann soll dein Plan beginnen?',
        hint: `Im Moment beginnt er im ${monthLabel(planStart())}`,
        go: 'Beginn wählen',
        done: has('start') || store.done.size > 0,
        run: () => openSheet({ kind: 'start' }),
      },
      {
        id: 'tool',
        icon: BookOpen,
        text: 'Womit möchtest du lesen?',
        hint: 'Im Bibleserver, in YouVersion oder in deiner eigenen Bibel',
        go: 'Aussuchen',
        done: has('tool'),
        run: () => openSheet({ kind: 'tool' }),
      },
      {
        id: 'group',
        icon: group ? UserPlus : Users,
        text: group ? 'Freunde einladen' : 'Mit Freunden lesen',
        hint: group ? 'Schick ihnen den Link zu deiner Gruppe' : 'In einer Gruppe seht ihr, wer gerade liest und wie weit ihr seid',
        go: group ? 'Einladen' : 'Gruppe anlegen',
        // Sending the link is what one can do oneself. Whether somebody comes is up to them.
        done: store.mates.length > 0 || (!!group && has('invited')),
        run: () => openSheet(group ? { kind: 'invite', group: group.id } : { kind: 'new-group' }),
      },
      (has('push') || (push.status !== 'unsupported' && push.status !== 'blocked')) && {
        id: 'push',
        icon: Bell,
        text: 'Mitteilungen einschalten',
        hint: 'Damit du merkst, wenn jemand zu lesen beginnt',
        go: 'Einschalten',
        done: has('push'),
        busy: push.busy,
        run: notifications,
      },
      {
        id: 'first',
        icon: BookmarkCheck,
        text: 'Die erste Lesung abhaken',
        hint: today().month < 0 ? `Ab dem 1. ${monthName(0)}, oder wenn du magst schon vorher` : 'Tippe auf „Gelesen“, wenn du fertig bist',
        go: 'Zur Lesung',
        done: store.done.size > 0,
        run: () => openSheet({ kind: 'day', day: (nextReading() ?? DAYS[0]).id }),
      },
    ];
    return all.filter((s) => s !== false);
  });
  let left = $derived(steps.filter((s) => !s.done).length);
  let picked = $state<string | null>(null);
  /** The one that was tapped, as long as it is open. Otherwise the first open one. */
  let shown = $derived((steps.find((s) => s.id === picked && !s.done) ?? steps.find((s) => !s.done))?.id);
</script>

{#if left && !has('steps-away')}
  <section class="card">
    <header>
      <h2>Zum Einstieg</h2>
      <div class="count">
        <span class="nb">{steps.length - left} von {steps.length}</span>
        <button class="icon away" aria-label="Nicht mehr zeigen" onclick={() => store.note('steps-away')}><X /></button>
      </div>
    </header>
    <ol>
      {#each steps as s (s.id)}
        {const Icon = $derived(s.done ? Check : s.icon)}
        <li class={{ done: s.done, shown: s.id === shown }}>
          <button disabled={s.done} aria-current={s.id === shown ? 'step' : undefined} aria-label={s.done ? `${s.text}, erledigt` : s.text} onclick={() => (picked = s.id)}><i><Icon /></i></button>
        </li>
      {/each}
    </ol>
    <!-- All of them lie on top of each other, so the card keeps its height from one to the next. -->
    <div class="words">
      {#each steps as s (s.id)}
        <div class={{ shown: s.id === shown }}>
          <h3>{s.text}</h3>
          <p class="soft">{s.hint}</p>
          <button class="btn main tight" disabled={s.busy} onclick={s.run}>{s.go}</button>
        </div>
      {/each}
    </div>
  </section>
{/if}

<style>
  header {
    align-items: center;
  }
  .count {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .away {
    margin: -8px -10px -8px 0;
  }
  ol {
    display: flex;
    list-style: none;
    margin: 4px 0 0;
    padding: 0 10px;
  }
  li {
    flex: 1;
    display: grid;
    position: relative;
  }
  /* The way from one station to the next, walked as far as the steps are done. */
  li:not(:last-child)::after {
    content: '';
    position: absolute;
    top: calc(50% - 1px);
    left: calc(50% + 21px);
    width: calc(100% - 42px);
    height: 2px;
    background: var(--line);
  }
  li.done::after {
    background: var(--accent-shape);
  }
  li button {
    display: grid;
    place-items: center;
    min-height: 48px;
  }
  li button:disabled {
    cursor: default;
  }
  i {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 1.5px solid var(--field);
    color: var(--ink);
    transition:
      background-color 0.25s,
      border-color 0.25s,
      color 0.25s,
      transform 0.35s var(--pop);
  }
  i :global(svg) {
    width: 20px;
    height: 20px;
  }
  .done i {
    border-color: var(--accent-shape);
    color: var(--accent-text);
  }
  .shown i {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
    transform: scale(1.06);
  }
  .words {
    display: grid;
    padding: 12px 18px 18px;
  }
  .words > div {
    grid-area: 1 / 1;
    visibility: hidden;
    opacity: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .words > .shown {
    visibility: visible;
    opacity: 1;
    transition: opacity 0.3s;
  }
  .words p {
    margin: 2px 0 13px;
  }
  .words .btn {
    margin-top: auto;
  }
  @media (max-width: 359px) {
    ol {
      padding: 0 6px;
    }
    li:not(:last-child)::after {
      left: calc(50% + 20px);
      width: calc(100% - 40px);
    }
    i {
      width: 38px;
      height: 38px;
    }
  }
</style>
