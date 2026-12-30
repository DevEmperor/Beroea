<script lang="ts">
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Check from '@lucide/svelte/icons/check';
  import Help from '@lucide/svelte/icons/circle-question-mark';
  import Play from '@lucide/svelte/icons/play';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import { BOOKS, DAYS, MONTH_NAMES, WEEKDAYS, type PlanDay } from '../../shared/plan.ts';
  import { bibleLink, chapterUrl, readsWith, videoFor } from '../lib/bible.ts';
  import { clock, today } from '../lib/clock.svelte.ts';
  import { capital, minutes, word } from '../lib/format.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { firstDay, monthName } from '../lib/schedule.svelte.ts';
  import { nextReading, openBefore, openThisMonth, store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import { MediaQuery } from 'svelte/reactivity';
  import { cover } from '../lib/cover.svelte.ts';
  import Chapters from './Chapters.svelte';
  import Cover from './Cover.svelte';
  import Scene from './Scene.svelte';

  /** The one thing to do now. */
  let { ahead = $bindable(false) }: { ahead?: boolean } = $props();

  let t = $derived(today());
  let reading = $derived(store.reading);
  let seen = $state<number[]>([]);
  let book = $derived(store.book);

  let upcoming = $derived(nextReading());
  let day = $derived<PlanDay | null>(t.day && !store.done.has(t.day.id) ? t.day : ahead ? (upcoming ?? null) : null);
  let url = $derived(day ? chapterUrl(store.prefs, day.chapters[0]) : null);
  let video = $derived(day && store.prefs.videos ? videoFor(day) : null);
  let open = $derived([...openBefore(), ...openThisMonth()]);
  /** The picture belongs to the month of what is read. */
  let month = $derived(reading && reading.day !== null ? DAYS[reading.day].month : day ? day.month : Math.min(23, Math.max(0, t.month)));
  /** From this width on the words stand beside what the picture shows, see Cover. */
  const beside = new MediaQuery('min-width: 640px');
  let first = $derived(firstDay());
  let daysLeft = $derived(Math.round((first.getTime() - new Date(t.year, t.m - 1, t.d).getTime()) / 86_400_000));

  /** Title and link of the current chapter of someone's own book. */
  let own = $derived.by(() => {
    if (!book || book.read >= book.total) return null;
    const n = book.read + 1;
    if (book.book === null || n > BOOKS[book.book].words.length) return { label: book.title, sub: `Kapitel ${n} von ${book.total}`, url: null, minutes: 10, chapters: [] as number[] };
    const b = BOOKS[book.book];
    const chapter = b.start + n - 1;
    return { label: `${b.name} ${n}`, sub: `Dein eigenes Lesen, Kapitel ${n} von ${book.total}`, url: chapterUrl(store.prefs, chapter), minutes: Math.max(1, Math.round(b.words[n - 1] / 200)), chapters: [chapter] };
  });

  let since = $derived(reading ? Math.max(0, Math.floor((clock.real - reading.from) / 60_000)) : 0);
  let part = $derived(reading ? Math.min(1, Math.max(0.03, (clock.real - reading.from) / (reading.minutes * 60_000))) : 0);

  function begin(d: PlanDay) {
    seen = store.prefs.tool === 'own' ? [] : [d.chapters[0]];
    store.start({ day: d });
  }
  function beginOwn(what: NonNullable<typeof own>) {
    seen = what.chapters;
    store.start(what);
  }
  function finish(d: PlanDay) {
    store.tick(d.id, true);
    ahead = false;
    toast(`${d.title} gelesen`, { action: { label: 'Rückgängig', run: () => store.tick(d.id, false) } });
  }
  let countedAt = 0;
  function finishOwn() {
    const b = store.book;
    if (!b) return store.stop();
    // Nobody reads a chapter in a second: that was a double tap.
    if (performance.now() - countedAt < 1000 && countedAt) return;
    countedAt = performance.now();
    const label = own?.label ?? b.title;
    store.stepBook(b, 1);
    if (store.book && store.book.read >= store.book.total) toast(`${b.title} ist ganz durch`);
    else toast(`${label} gelesen`, { action: { label: 'Rückgängig', run: () => store.book && store.stepBook(store.book, -1) } });
  }
</script>

{#snippet ref(text: string)}
  {#each text.split(', ') as p, i (i)}{#if i}{', '}{/if}<span class="nb">{p}</span>{/each}
{/snippet}

<Cover>
  {#snippet picture()}<Scene {month} at={beside.current ? 0.7 : 0.5} onshow={(p) => (cover.tone = p.top)} />{/snippet}
  {#if reading}
    <p class="state">{since < 1 ? 'Du hast gerade angefangen' : `Du liest seit ${since === 1 ? 'einer Minute' : `${since} Minuten`}`}</p>
    <h1 class={{ long: reading.day === null && reading.label.length > 32 }}>{@render ref(reading.label)}</h1>
    <p class="soft">
      {store.me?.quiet || !store.me?.share ? 'Du liest still, deine Gruppe sieht es nicht' : store.mates.length ? 'Deine Gruppe sieht das, auch wenn du dein Smartphone weglegst' : `Etwa ${minutes(reading.minutes)}`}
    </p>
    {#if store.prefs.tool !== 'own'}
      {const chapters = $derived(reading.day !== null ? DAYS[reading.day].chapters : (own?.chapters ?? []))}
      {#if chapters.length}<div class="chapters"><Chapters {chapters} bind:seen /></div>{/if}
    {/if}
    <div class="acts">
      <button class="btn main fill" style:--part={part} onclick={() => (reading.day !== null ? finish(DAYS[reading.day]) : finishOwn())}><span><Check />Fertig gelesen</span></button>
      <button class="btn" onclick={() => store.stop()}>Abbrechen</button>
    </div>
  {:else if t.month < 0 && !ahead}
    <p class="soft">{t.label}</p>
    <h1>{daysLeft === 1 ? 'Morgen geht es los' : `Noch ${word(daysLeft)} Tage`}</h1>
    <p class="soft">Am {WEEKDAYS[first.getDay()]}, dem 1. {MONTH_NAMES[first.getMonth()]}{first.getFullYear() > t.year + (daysLeft < 60 ? 1 : 0) ? ` ${first.getFullYear()}` : ''}, beginnt dein Plan mit <span class="nb">{DAYS[0].title}</span></p>
    <div class="acts">
      {#if store.groups.length}
        <button class="btn main" onclick={() => openSheet({ kind: 'invite', group: store.groups[0].id })}><UserPlus />Freunde einladen</button>
      {:else}
        <button class="btn main" onclick={() => openSheet({ kind: 'new-group' })}><UserPlus />Gruppe anlegen</button>
      {/if}
      <button class="btn" onclick={() => (ahead = true)}>Schon anfangen</button>
    </div>
    <button class="link" onclick={() => openSheet({ kind: 'start' })}>Einen anderen Beginn wählen</button>
  {:else if day}
    <p class="soft">{day.id === t.day?.id ? t.label : `Vorausgelesen für den ${day.d}. ${monthName(day.month)}`}</p>
    <h1>{@render ref(day.title)}</h1>
    <p class="soft">Etwa {minutes(day.minutes)}, <button class="with nb" onclick={() => openSheet({ kind: 'tool' })}>{readsWith(store.prefs)}</button></p>
    <div class="acts">
      {#if url}<a class="btn main" {...bibleLink(url)} onclick={() => setTimeout(begin, 60, day)}><BookOpen />Jetzt lesen</a>
      {:else}<button class="btn main" onclick={() => begin(day)}><BookOpen />Jetzt lesen</button>{/if}
      <button class="btn" onclick={() => finish(day)}><Check />Gelesen</button>
    </div>
    {#if video}<a class="link" href={video.url} target="_blank" rel="noopener noreferrer"><Play />Überblick zu {video.about} ansehen</a>{/if}
  {:else if t.day}
    {const result = $derived(store.quiz.get(t.day.id))}
    <p class="soft">{t.label}</p>
    <h1>Für heute fertig</h1>
    <p class="soft">{upcoming ? (upcoming.month === t.month ? `Als Nächstes kommt ${upcoming.title}` : `Der ${MONTH_NAMES[t.m - 1]} ist geschafft, bis zum Monatsende ist freie Zeit`) : 'Du hast die ganze Bibel gelesen'}</p>
    <div class="acts">
      {#if store.prefs.quiz && !result}<a class="btn main" href="/quiz/{t.day.id}"><Help />Vier Fragen dazu</a>{/if}
      {#if upcoming}<button class="btn" onclick={() => (ahead = true)}>Weiterlesen</button>{/if}
    </div>
    {#if result}<p class="soft after">Im Quiz {result[1] === 1 ? 'war eine Antwort' : `waren ${result[1]} von ${result[2]} Antworten`} richtig</p>{/if}
    {#if open.length}<button class="link" onclick={() => openSheet({ kind: 'day', day: open[0].id })}>Offenes nachholen, zuerst {open[0].title}</button>{/if}
  {:else if t.month >= 24}
    <p class="soft">{t.label}</p>
    <h1>{!open.length ? 'Einmal durch die ganze Bibel' : open.length <= 60 ? 'Fast geschafft' : 'Es geht weiter'}</h1>
    <p class="soft">{open.length ? `${capital(word(open.length))} ${open.length === 1 ? 'Lesung ist' : 'Lesungen sind'} noch offen` : 'Du hast alle 1189 Kapitel gelesen'}</p>
    <div class="acts">
      {#if open.length}<button class="btn main" onclick={() => openSheet({ kind: 'day', day: open[0].id })}>Weiter mit {open[0].title}</button>
      {:else}<a class="btn main" href="/review">Zum Rückblick</a>{/if}
    </div>
  {:else if own}
    <p class="soft">{t.label}, freie Zeit</p>
    <h1 class={{ long: own.label.length > 32 }}>{own.label}</h1>
    <p class="soft">{own.sub}</p>
    <div class="acts">
      {#if own.url}<a class="btn main" {...bibleLink(own.url)} onclick={() => setTimeout(beginOwn, 60, own)}><BookOpen />Jetzt lesen</a>
      {:else}<button class="btn main" onclick={() => store.start(own!)}><BookOpen />Jetzt lesen</button>{/if}
      <button class="btn" onclick={finishOwn}><Check />Gelesen</button>
    </div>
    <button class="link" onclick={() => openSheet({ kind: 'own' })}>Etwas anderes aussuchen</button>
  {:else}
    <p class="soft">{t.label}</p>
    <h1>Freie Zeit</h1>
    <p class="soft">{open.length ? 'Du kannst Offenes nachholen oder lesen, was du möchtest' : `Bis zum Ende des Monats kannst du lesen, was du möchtest`}</p>
    <div class="acts">
      {#if open.length}<button class="btn main" onclick={() => openSheet({ kind: 'day', day: open[0].id })}>Nachholen: {open[0].title}</button>{/if}
      <button class={['btn', { main: !open.length }]} onclick={() => openSheet({ kind: 'own' })}>Etwas aussuchen</button>
      {#if upcoming && !open.length}<button class="btn" onclick={() => (ahead = true)}>Vorauslesen</button>{/if}
    </div>
  {/if}
</Cover>

<style>
  h1 {
    font-size: clamp(42px, 12.5vw, 80px);
    line-height: 1;
    font-weight: 760;
    font-stretch: 80%;
    margin: 5px 0 11px;
    overflow-wrap: break-word;
  }
  /* A title of one's own may have up to 80 letters. */
  h1.long {
    font-size: clamp(27px, 7.4vw, 44px);
    line-height: 1.08;
  }
  h1.long :global(.nb) {
    white-space: normal;
  }
  .state {
    font-weight: 620;
  }
  .with {
    text-decoration: underline;
    text-decoration-color: var(--field);
    text-underline-offset: 3px;
    /* A tall target that does not move the line. */
    padding-block: 10px;
    margin-block: -10px;
  }
  .acts {
    margin-top: 20px;
  }
  .chapters {
    margin-top: 16px;
  }
  .link {
    margin: 8px 0 -10px;
  }
  .after {
    margin-top: 14px;
  }
  /* The start button has become the progress of the reading: it fills while the time goes by. */
  .fill {
    position: relative;
    overflow: hidden;
    background: color-mix(in oklab, var(--accent) 74%, black);
  }
  .fill::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--accent);
    transform: scaleX(var(--part));
    transform-origin: left;
    transition: transform 15s linear;
  }
  .fill span {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 9px;
  }
  @media (hover: hover) {
    .fill:hover {
      background: color-mix(in oklab, var(--accent) 74%, black);
    }
  }
</style>
