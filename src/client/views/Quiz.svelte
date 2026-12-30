<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import { tick } from 'svelte';
  import { DAYS } from '../../shared/plan.ts';
  import { capital, word } from '../lib/format.ts';
  import { questionsFor, shuffled, type Question } from '../lib/quiz.ts';
  import { back } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  let { id }: { id: number } = $props();
  let day = $derived(DAYS[id]);
  let questions = $state.raw<Question[] | null>(null);
  let failed = $state(false);

  let at = $state(0);
  /** Order in which the answers are shown, new every time. */
  let mix = $state.raw<number[][]>([]);
  let picked = $state<number | null>(null);
  let order = $state<number[]>([]);
  let checked = $state(false);
  let results = $state<boolean[]>([]);
  /** Result of the first time, if this is not the first. */
  let earlier = $state<number | null>(null);
  let box = $state<HTMLDivElement>();

  let q = $derived(questions?.[at]);
  let finished = $derived(questions !== null && at >= questions.length);
  let score = $derived(results.filter(Boolean).length);

  $effect(() => {
    const d = day;
    failed = false;
    questionsFor(d).then(
      (qs) => {
        questions = qs;
        begin();
      },
      () => (failed = true),
    );
  });
  function begin() {
    earlier = store.quiz.get(id)?.[1] ?? null;
    mix = questions!.map((x) => {
      if (x.type === 'choice') return shuffled(4);
      if (x.type === 'truth') return [0, 1];
      // Never already in the right order.
      let m = shuffled(4);
      while (m.every((v, i) => v === i)) m = shuffled(4);
      return m;
    });
    at = 0;
    results = [];
    reset();
  }
  function reset() {
    picked = null;
    order = [];
    checked = false;
  }
  async function settle(right: boolean) {
    checked = true;
    results = [...results, right];
    if (at === questions!.length - 1) store.saveQuiz(id, score, questions!.length);
    await tick();
    box?.querySelector<HTMLElement>('.next')?.focus({ preventScroll: true });
  }
  function choose(i: number) {
    if (checked || !q) return;
    picked = i;
    if (q.type === 'choice') void settle(i === q.answer);
    else if (q.type === 'truth') void settle((i === 0) === q.answer);
  }
  function sort(i: number) {
    if (checked) return;
    order = order.includes(i) ? order.filter((x) => x !== i) : [...order, i];
  }
  async function next() {
    at++;
    reset();
    await tick();
    box?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }
  const refs = (x: Question) => (x.type === 'order' ? x.items.map((i) => i.ref).join(', ') : x.ref);
  let truth = $derived(q?.type === 'truth' ? q.answer : false);
</script>

<div class="quiz" bind:this={box}>
  <div class="bar">
    <h1>{day.title}</h1>
    <button class="icon" aria-label="Quiz verlassen" onclick={() => back('/')}><X /></button>
  </div>

  {#if failed}
    <p class="soft">Die Fragen konnten nicht geladen werden. Versuche es noch einmal, wenn du wieder online bist.</p>
    <div class="acts"><button class="btn" onclick={() => back('/')}>Zurück</button></div>
  {:else if !questions}
    <div class="ghosts" aria-hidden="true"><div class="ghost"></div><div class="ghost"></div><div class="ghost"></div><div class="ghost"></div></div>
  {:else}
    <div class="progress" role="img" aria-label={finished ? 'Fertig' : `Frage ${at + 1} von ${questions.length}`}>
      {#each questions as _, i (i)}<i class={{ right: results[i] === true, wrong: results[i] === false, here: i === at }}></i>{/each}
    </div>

    {#if q}
      {#key at}
        <div class="step">
          <h2 tabindex="-1">{#if q.type === 'truth'}<span class="ask">Stimmt das?</span>{/if}{q.q}</h2>
          {#if q.type === 'order'}
            {#if !checked}<p class="soft how">Tippe die Sätze in der richtigen Reihenfolge an</p>{/if}
            <div class="opts">
              {#each checked ? [0, 1, 2, 3] : mix[at] as i (i)}
                {const n = $derived(order.indexOf(i))}
                <button disabled={checked} class={{ good: checked && n === i, bad: checked && n !== i }} aria-label="{q.items[i].text}{n >= 0 ? `, an Stelle ${n + 1}` : ''}" onclick={() => sort(i)}>
                  <span class={['n', { 'set-n': n >= 0 }]}>{n >= 0 ? n + 1 : ''}</span>
                  <span>{q.items[i].text}{#if checked}<small>{q.items[i].ref}{n !== i ? `, bei dir an Stelle ${n + 1}` : ''}</small>{/if}</span>
                </button>
              {/each}
            </div>
            {#if !checked}<div class="acts"><button class="btn main" disabled={order.length < 4} onclick={() => q?.type === 'order' && settle(order.every((v, i) => v === i))}>Reihenfolge prüfen</button></div>{/if}
          {:else}
            <div class="opts">
              {#each mix[at] as i (i)}
                {const right = $derived(q.type === 'choice' ? i === q.answer : (i === 0) === truth)}
                <button disabled={checked} class={{ good: checked && right, bad: checked && !right && picked === i, rest: checked && !right && picked !== i }} onclick={() => choose(i)}>
                  <span>{q.type === 'choice' ? q.options[i] : i === 0 ? 'Ja, das stimmt' : 'Nein, das stimmt nicht'}</span>
                  {#if checked && right}<Check />{:else if checked && picked === i}<X />{/if}
                </button>
              {/each}
            </div>
          {/if}
          <div class={['reveal', { open: checked }]}>
            <div>
              {#if checked}
                <div class="why" role="status">
                  <p><b>{results[at] ? 'Richtig.' : 'Leider nicht.'}</b> {q.why}</p>
                  {#if q.type !== 'order'}<p class="soft">{refs(q)}</p>{/if}
                </div>
                <div class="acts"><button class="btn main next" onclick={next}>{at < questions.length - 1 ? 'Nächste Frage' : 'Ergebnis zeigen'}</button></div>
              {/if}
            </div>
          </div>
        </div>
      {/key}
    {:else if finished}
      <div class="step">
        <h2 tabindex="-1" class="end">{score === questions.length ? 'Alle vier richtig' : score === 0 ? 'Diesmal keine richtig' : `${capital(word(score))} von vier richtig`}</h2>
        <p class="soft">{earlier !== null ? `Gezählt wird dein erster Versuch mit ${word(earlier)} von vier` : 'Dein Ergebnis zählt in den Rückblick und ist für deine Gruppe in der Summe zu sehen'}</p>
        <ul class="recap">
          {#each questions as x, i (i)}
            <li><span class={['flag', { yes: results[i] }]}>{#if results[i]}<Check />{:else}<X />{/if}</span><div>{x.q}<small>{refs(x)}</small></div></li>
          {/each}
        </ul>
        <div class="acts"><button class="btn main" onclick={() => back('/')}>Fertig</button><button class="btn" onclick={begin}>Noch einmal</button></div>
      </div>
    {/if}
  {/if}
</div>

<style>
  .quiz {
    max-width: 640px;
    margin: 0 auto;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  h1 {
    flex: 1;
    font-size: 19px;
    font-weight: 650;
    font-stretch: 100%;
  }
  .progress {
    display: flex;
    gap: 5px;
    margin: 10px 0 26px;
  }
  .progress i {
    flex: 1;
    height: 6px;
    border-radius: 9px;
    background: var(--line);
    transition:
      background-color 0.3s,
      transform 0.4s var(--pop);
  }
  .progress .here {
    background: var(--field);
  }
  .progress .right {
    background: var(--good);
  }
  .progress .wrong {
    background: var(--accent-shape);
  }
  h2 {
    font-size: clamp(22px, 5.6vw, 27px);
    font-stretch: 88%;
    line-height: 1.24;
    margin-bottom: 18px;
    text-wrap: pretty;
  }
  .ask {
    display: block;
    color: var(--soft);
    font-size: 17px;
    font-weight: 500;
    font-stretch: 100%;
    margin-bottom: 4px;
  }
  .how {
    margin: -10px 0 14px;
  }
  .step {
    animation: in 0.34s var(--out);
  }
  @keyframes in {
    from {
      opacity: 0;
      transform: translateX(22px);
    }
  }
  .opts > button {
    background: var(--paper);
  }
  .opts > button[disabled] {
    cursor: default;
    opacity: 1;
  }
  .opts > .rest[disabled] {
    opacity: 0.6;
  }
  .opts > button :global(svg) {
    margin-inline-start: auto;
  }
  .good {
    border-color: var(--good) !important;
    background: color-mix(in oklab, var(--good) 13%, var(--paper)) !important;
    animation: confirm 0.5s var(--out);
  }
  .good :global(svg) {
    color: var(--good);
  }
  .bad {
    border-color: var(--accent-text) !important;
  }
  .bad :global(svg) {
    color: var(--accent-text);
  }
  /* A ring runs outwards once from the right answer. */
  @keyframes confirm {
    from {
      box-shadow: 0 0 0 0 color-mix(in oklab, var(--good) 50%, transparent);
    }
    to {
      box-shadow: 0 0 0 12px transparent;
    }
  }
  .n {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    border: 1.5px solid var(--field);
    display: grid;
    place-items: center;
    font-weight: 650;
    font-size: 16px;
    flex: none;
    transition:
      background-color 0.2s,
      color 0.2s,
      transform 0.35s var(--pop);
  }
  .set-n {
    background: var(--ink);
    color: var(--paper);
    border-color: var(--ink);
    transform: scale(1.06);
  }
  .acts {
    margin-top: 16px;
  }
  .acts .main {
    flex: 1;
  }
  .reveal {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.4s var(--out);
  }
  .reveal.open {
    grid-template-rows: 1fr;
  }
  .reveal > div {
    overflow: hidden;
    /* Room for the focus ring of the button. */
    margin: 0 -4px;
    padding: 0 4px;
  }
  .reveal.open > div {
    padding-bottom: 4px;
  }
  .why {
    margin-top: 16px;
    padding: 14px 16px;
    border-radius: 15px;
    background: var(--paper);
  }
  .why .soft {
    margin-top: 5px;
    font-size: 15px;
  }
  .end {
    font-size: clamp(32px, 9vw, 44px);
    font-weight: 720;
    font-stretch: 84%;
    margin-bottom: 6px;
  }
  .recap {
    background: var(--paper);
    border-radius: 20px;
    margin-top: 20px;
  }
  .recap li {
    display: flex;
    gap: 13px;
    padding: 13px 16px;
    border-top: 1px solid var(--line);
    line-height: 1.35;
  }
  .recap li:first-child {
    border-top: 0;
  }
  .recap small {
    display: block;
    color: var(--soft);
    font-size: 15px;
  }
  .flag {
    color: var(--accent-text);
    margin-top: 1px;
  }
  .flag.yes {
    color: var(--good);
  }
  .ghosts {
    display: grid;
    gap: 10px;
    margin-top: 40px;
  }
  .ghosts .ghost {
    height: 56px;
    border-radius: 15px;
  }
  .ghosts .ghost:first-child {
    height: 32px;
    width: 80%;
    margin-bottom: 12px;
  }
</style>
