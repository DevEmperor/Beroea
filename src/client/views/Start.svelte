<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import { onMount } from 'svelte';
  import { BOOKS, CHAPTERS, dayDate, DAYS } from '../../shared/plan.ts';
  import Avatar from '../components/Avatar.svelte';
  import BookEdge from '../components/BookEdge.svelte';
  import Mark from '../components/Mark.svelte';
  import MiniEdge from '../components/MiniEdge.svelte';
  import { motion } from '../lib/device.svelte.ts';

  /** For everyone without an account: what it is, with the real plan to play with. */
  let at = $state(0);
  let touched = false;
  let days = $derived(new Set(Array.from({ length: at + 1 }, (_, i) => i)));
  let day = $derived(DAYS[at]);
  let chapters = $derived(DAYS.slice(0, at + 1).reduce((n, d) => n + d.chapters.length, 0));

  onMount(() => {
    if (!motion()) return void (at = 100);
    // Runs through the first months once, so it is clear what the slider does.
    let frame = 0;
    const from = performance.now();
    const run = (now: number) => {
      if (touched) return;
      const q = Math.min(1, Math.max(0, now - from) / 2600);
      at = Math.round(100 * (1 - (1 - q) ** 3));
      if (q < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  });

  /** One of the four questions about the 12th of January (data/quiz/2027-01.json). */
  const EXAMPLE = {
    q: 'Was sieht Jakob in Bethel im Traum?',
    options: ['Einen Dornbusch, der brennt und bleibt', 'Eine Leiter zum Himmel mit Gottes Engeln', 'Sterne, die sich vor ihm tief verneigen', 'Ein Heer von Engeln, das ihn umlagert'],
    answer: 1,
    ref: '1. Mose 28,12',
    why: 'Oben steht der HERR und sagt ihm Land, Nachkommen und seine Begleitung zu',
  };
  let picked = $state<number | null>(null);

  const friends = [
    { name: 'Miriam', color: '#2060c9', says: 'liest gerade', sub: 'Hiob 15–17, seit 6 Minuten', live: true, days: new Set(Array.from({ length: 39 }, (_, i) => i)) },
    { name: 'Tobias', color: '#2a7a3b', says: '', sub: 'Hat heute um 06:50 gelesen', live: false, days: new Set(Array.from({ length: 44 }, (_, i) => i)) },
  ];
</script>

<div class="start">
  <header class="bar">
    <a class="name" href="/"><Mark size={32} />Beröa</a>
    <a class="btn tight" href="/anmelden">Anmelden</a>
  </header>

  <section class="first">
    <h1 tabindex="-1">Die ganze Bibel in zwei Jahren, zusammen mit Freunden</h1>
    <p class="lead">Beröa ist ein Leseplan für 2027 und 2028. Vom 1. bis zum 15. jedes Monats liest du etwa zehn Minuten am Tag. Danach ist Zeit für eigenes Lesen oder für das, was liegen geblieben ist.</p>
    <div class="acts"><a class="btn main" href="/registrieren">Konto anlegen</a><a class="btn" href="/plan/druck">Den ganzen Plan ansehen</a></div>
  </section>

  <section class="try">
    <BookEdge {days} live={false} />
    <input type="range" min="0" max="359" bind:value={at} oninput={() => (touched = true)} onpointerdown={() => (touched = true)} aria-label="Tag im Plan" aria-valuetext="{dayDate(day)}, {day.title}" />
    <p><b>{dayDate(day)}</b><span class="ref">{day.title}</span></p>
    <p class="soft">So sieht der Schnitt einer Bibel aus, wenn sich jede gelesene Seite färbt. Bis zu diesem Tag sind es {chapters} von {CHAPTERS.length} Kapiteln aus {BOOKS.length} Büchern.</p>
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
          <MiniEdge days={f.days} color={f.color} label="Beispiel" />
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
    <a class="btn main" href="/registrieren">Konto anlegen</a>
  </section>

  <footer>
    <a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a><a href="https://github.com/DevEmperor/Beroea" target="_blank" rel="noopener noreferrer">Quellcode</a>
  </footer>
</div>

<style>
  .start {
    max-width: 880px;
    margin: 0 auto;
    padding: 14px 18px calc(30px + var(--safe-b));
  }
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: clamp(26px, 7vh, 70px);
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
    max-width: 13em;
  }
  .lead {
    font-size: clamp(18px, 4.6vw, 20px);
    margin: 18px 0 24px;
    max-width: 35em;
    text-wrap: pretty;
  }
  .try {
    margin: clamp(38px, 8vh, 64px) 0;
  }
  .try p {
    max-width: 38em;
    text-wrap: pretty;
  }
  .try p:first-of-type {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    align-items: baseline;
    margin: 6px 0 4px;
    font-size: 19px;
  }
  /* Two lines on a phone in any case, so the page stands still while the slider moves. */
  @media (max-width: 559px) {
    .try p:first-of-type {
      display: grid;
    }
  }
  input[type='range'] {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 44px;
    margin: 4px 0 0;
    background: none;
    cursor: grab;
    touch-action: pan-y;
  }
  input[type='range']:active {
    cursor: grabbing;
  }
  input[type='range']::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 4px;
    background: var(--line);
  }
  input[type='range']::-moz-range-track {
    height: 4px;
    border-radius: 4px;
    background: var(--line);
  }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 28px;
    height: 28px;
    margin-top: -12px;
    border-radius: 50%;
    background: var(--accent);
    border: 4px solid var(--paper);
    box-shadow: var(--shade);
    transition: transform 0.2s var(--out);
  }
  input[type='range']::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--accent);
    border: 4px solid var(--paper);
    box-shadow: var(--shade);
  }
  input[type='range']:active::-webkit-slider-thumb {
    transform: scale(1.15);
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
