<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import { MediaQuery } from 'svelte/reactivity';
  import { DAYS, daysOf, MONTHS } from '../../shared/plan.ts';
  import Avatar from '../components/Avatar.svelte';
  import Cells from '../components/Cells.svelte';
  import Cover from '../components/Cover.svelte';
  import Mark from '../components/Mark.svelte';
  import Scene from '../components/Scene.svelte';
  import TwoYears from '../components/TwoYears.svelte';
  import { cover } from '../lib/cover.svelte.ts';
  import { list } from '../lib/format.ts';
  import { contents } from '../lib/progress.ts';

  const beside = new MediaQuery('min-width: 640px');
  /** For everyone without an account: what it is, with the real plan to look through. */
  let month = $state(5);
  /** Someone who is in the middle of the fifth month. */
  const read = new Set(Array.from({ length: 69 }, (_, i) => i));
  let minutes = $derived(Math.round(daysOf(month).reduce((n, d) => n + d.minutes, 0) / 15));

  /** One of the four questions about the 12th of January (data/quiz/month-01.json). */
  const EXAMPLE = {
    q: 'Was sieht Jakob in Bethel im Traum?',
    options: ['Einen Dornbusch, der brennt und bleibt', 'Eine Leiter zum Himmel mit Gottes Engeln', 'Sterne, die sich vor ihm tief verneigen', 'Ein Heer von Engeln, das ihn umlagert'],
    answer: 1,
    ref: '1. Mose 28,12',
    why: 'Oben steht der HERR und sagt ihm Land, Nachkommen und seine Begleitung zu',
  };
  let picked = $state<number | null>(null);

  const friends = [
    { name: 'Miriam', color: '#2060c9', says: 'liest gerade', sub: 'Hiob 15–17, seit 6 Minuten', live: true, days: new Set(Array.from({ length: 27 }, (_, i) => i)) },
    { name: 'Tobias', color: '#2a7a3b', says: '', sub: 'Hat heute um 06:50 gelesen', live: false, days: new Set(Array.from({ length: 28 }, (_, i) => i)) },
  ];
</script>

<div class="first">
  <header class="on-picture light" data-ground="--t{cover.tone}">
    <a class="name" href="/"><Mark size={32} />Beröa</a>
    <a class="btn tight" href="/login">Anmelden</a>
  </header>
  <Cover plain>
    {#snippet picture()}<Scene month={0} at={beside.current ? 0.7 : 0.5} onshow={(p) => (cover.tone = p.top)} />{/snippet}
    <h1 tabindex="-1">Die ganze Bibel in&nbsp;zwei&nbsp;Jahren, zusammen mit&nbsp;Freunden</h1>
    <p class="lead">Beröa ist ein Leseplan, mit dem du in jedem Monat beginnen kannst. Vom 1. bis zum 15. liest du etwa zehn Minuten am Tag. Danach ist Zeit für eigenes Lesen oder für das, was liegen geblieben ist.</p>
    <div class="acts"><a class="btn main" href="/register">Konto anlegen</a><a class="btn" href="/plan/print">Den ganzen Plan ansehen</a></div>
  </Cover>
</div>

<div class="start">
  <section class="try">
    <div>
      <h2>Zwei Jahre auf einen Blick</h2>
      <p class="soft">Jeder Monat hat 15 Lesungen. Hast du alle abgehakt, bekommt er sein Bild. Tippe auf einen Monat, um zu sehen, was dann dran ist.</p>
    </div>
    <div class="card">
      <TwoYears days={read} numbered picked={month} pick={(m) => (month = m)} />
      <p class="what" aria-live="polite"><b>{MONTHS[month].theme}</b><span>{list(contents(month)).replaceAll('–', '\u2060–\u2060')}</span><small>Etwa {minutes} Minuten am Tag</small></p>
    </div>
  </section>

  <section class="with">
    <div>
      <h2>Du siehst, wer gerade liest</h2>
      <p class="soft">Wenn jemand aus deiner Gruppe zu lesen beginnt, bekommst du auf Wunsch eine Mitteilung und kannst mitlesen. Den Text öffnest du im ERF Bibleserver, in YouVersion oder in deiner eigenen Bibel auf Papier.</p>
    </div>
    <ul aria-label="Beispiel für eine Gruppe">
      {#each friends as f (f.name)}
        <li>
          <div class="who"><Avatar name={f.name} color={f.color} live={f.live} /><span><b>{f.name}</b> {f.says}<small>{f.sub}</small></span></div>
          <Cells month={1} days={f.days} due={27} color={f.color} />
        </li>
      {/each}
    </ul>
  </section>

  <section class="with">
    <div>
      <h2>Und nach dem Lesen vier Fragen</h2>
      <p class="soft">Zu jeder der 360 Lesungen gibt es ein kleines Quiz, das man nur schafft, wenn man aufmerksam gelesen hat. Diese hier gehört zu {DAYS[11].title}.</p>
    </div>
    <div class="quiz">
      <h3>{EXAMPLE.q}</h3>
      <div class="opts">
        {#each EXAMPLE.options as o, i (o)}
          <button disabled={picked !== null} class={{ good: picked !== null && i === EXAMPLE.answer, bad: picked === i && i !== EXAMPLE.answer, rest: picked !== null && picked !== i && i !== EXAMPLE.answer }} onclick={() => (picked = i)}>
            <span>{o}</span>{#if picked !== null && i === EXAMPLE.answer}<Check />{:else if picked === i}<X />{/if}
          </button>
        {/each}
      </div>
      <p class="soft why" role="status">{#if picked !== null}{EXAMPLE.why} ({EXAMPLE.ref}){/if}</p>
    </div>
  </section>

  <section class="last">
    <h2>Beröa kostet nichts</h2>
    <p class="soft">Es gibt keine Werbung, und der Quellcode ist offen. In Beröa forschten die Leute täglich in der Schrift, ob es sich so verhielte. So steht es in Apostelgeschichte 17, Vers 11, daher der Name.</p>
    <a class="btn main" href="/register">Konto anlegen</a>
  </section>

  <footer>
    <a href="/imprint">Impressum</a><a href="/privacy">Datenschutz</a><a href="https://github.com/DevEmperor/Beroea" target="_blank" rel="noopener noreferrer">Quellcode</a>
  </footer>
</div>

<style>
  .start {
    max-width: 880px;
    margin: 0 auto;
    padding: 0 18px calc(30px + var(--safe-b));
  }
  .first {
    position: relative;
  }
  header {
    position: absolute;
    z-index: 1;
    inset: calc(14px + env(safe-area-inset-top)) 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    max-width: 880px;
    margin: 0 auto;
    padding: 0 18px;
    color: #fff;
  }
  .name {
    display: flex;
    align-items: center;
    gap: 11px;
    font-weight: 740;
    font-size: 25px;
    font-stretch: 88%;
    text-decoration: none;
    min-height: 44px;
  }
  .first h1 {
    font-size: clamp(39px, 10.4vw, 74px);
    line-height: 1.02;
    font-weight: 760;
    font-stretch: 80%;
    max-width: 9em;
  }
  .lead {
    font-size: clamp(18px, 4.6vw, 20px);
    margin: 18px 0 24px;
    max-width: 27em;
    text-wrap: pretty;
  }
  .try {
    margin: clamp(38px, 8vh, 64px) 0;
  }
  .try h2 + p {
    max-width: 38em;
    margin-bottom: 18px;
  }
  .try .card {
    padding: 18px 18px 20px;
    margin: 0;
  }
  /* As high as almost every month needs, so the page stands still while someone looks through them. */
  .what {
    margin-top: 18px;
    padding-top: 15px;
    border-top: 1px solid var(--line);
    min-height: 139px;
  }
  @media (min-width: 760px) {
    .what {
      min-height: 115px;
    }
  }
  .what b,
  .what span {
    display: block;
  }
  .what b {
    font-size: 19px;
  }
  h2 {
    font-size: clamp(24px, 6vw, 32px);
    font-stretch: 84%;
    font-weight: 700;
    line-height: 1.12;
    margin-bottom: 8px;
  }
  .with {
    display: grid;
    gap: 22px;
    margin-bottom: clamp(38px, 8vh, 64px);
    align-items: center;
  }
  section > .soft,
  .with .soft {
    max-width: 38em;
    text-wrap: pretty;
  }
  .with ul {
    background: var(--paper);
    border-radius: 20px;
  }
  .quiz h3 {
    font-size: 18.5px;
    margin-bottom: 12px;
    text-wrap: pretty;
  }
  .opts > button {
    background: var(--paper);
  }
  .opts > button[disabled] {
    cursor: default;
  }
  .opts > button :global(svg) {
    margin-inline-start: auto;
  }
  .opts > .rest {
    opacity: 0.6;
  }
  .opts > .good {
    border-color: var(--good);
    background: color-mix(in oklab, var(--good) 13%, var(--paper));
  }
  .good :global(svg) {
    color: var(--good);
  }
  .opts > .bad {
    border-color: var(--accent-text);
  }
  .bad :global(svg) {
    color: var(--accent-text);
  }
  .why {
    margin-top: 12px;
    min-height: 2.9em;
  }
  .last .btn {
    margin-top: 20px;
  }
  .with li {
    padding: 14px 18px 17px;
    border-top: 1px solid var(--line);
  }
  .with li:first-child {
    border-top: 0;
  }
  .who {
    display: flex;
    align-items: center;
    gap: 13px;
    margin-bottom: 11px;
    line-height: 1.32;
  }
  small {
    display: block;
    color: var(--soft);
    font-size: 15px;
  }
  footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0 22px;
    margin-top: 52px;
    color: var(--soft);
  }
  footer a {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    text-underline-offset: 4px;
    text-decoration-color: var(--line);
  }
  @media (min-width: 760px) {
    .with {
      grid-template-columns: 1fr 1fr;
      gap: 40px;
    }
  }
</style>
