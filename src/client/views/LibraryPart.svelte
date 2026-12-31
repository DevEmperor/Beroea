<script lang="ts">
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Bookmark from '@lucide/svelte/icons/bookmark';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Clock from '@lucide/svelte/icons/clock';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Flame from '@lucide/svelte/icons/flame';
  import Gem from '@lucide/svelte/icons/gem';
  import Key from '@lucide/svelte/icons/key-round';
  import Landmark from '@lucide/svelte/icons/landmark';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import List from '@lucide/svelte/icons/list';
  import ListCheck from '@lucide/svelte/icons/list-check';
  import ListTree from '@lucide/svelte/icons/list-tree';
  import MessageCircleX from '@lucide/svelte/icons/message-circle-x';
  import ScrollText from '@lucide/svelte/icons/scroll-text';
  import Star from '@lucide/svelte/icons/star';
  import Target from '@lucide/svelte/icons/target';
  import { tick, type Component } from 'svelte';
  import { BOOKS } from '../../shared/plan.ts';
  import Bulbs from '../components/Bulbs.svelte';
  import LibraryBlocks from '../components/LibraryBlocks.svelte';
  import LibraryText from '../components/LibraryText.svelte';
  import { errorText } from '../lib/api.ts';
  import { imageUrl, loadIndex, loadPart, plain, rememberPlace, sections, theIndex, type Block, type Part, type Section } from '../lib/library.svelte.ts';
  import { chaptersOf } from '../lib/progress.ts';
  import { openSheet, route } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  /** One part of the library, usually about one book of the Bible. */
  let { id }: { id: string } = $props();
  const ICONS: Record<string, Component> = {
    kern: Target, time: CalendarDays, unique: Gem, outline: ListTree, famous: Star, god: Flame, words: Key, claims: MessageCircleX, verses: Bookmark, hard: EyeOff, facts2: ScrollText,
    light: Lightbulb, minutes: Clock, done: ListCheck, facts: Landmark,
  };

  let part = $state.raw<Part | null>(null);
  let failed = $state('');
  $effect(() => {
    failed = '';
    Promise.all([loadPart(id), loadIndex()]).then(
      ([p]) => (part = p),
      (e) => (failed = errorText(e)),
    );
  });

  let secs = $derived(part ? sections(part) : []);
  /** The picture stands above the title, everything else keeps its order. */
  let cover = $derived(part?.kind === 'book' && part.body[0]?.k === 'img' ? part.body[0] : null);
  type Row = { blocks: Block[]; from: number } | { pair: (Section & { anchor: string })[] };
  let rows = $derived.by(() => {
    const out: Row[] = [];
    let s = 0;
    part?.body.forEach((b, n) => {
      if (n === 0 && cover) return;
      const last = out.at(-1);
      if (b.k === 'sec') {
        const sec = secs[s++];
        // Two short lists stand side by side.
        if (b.key === 'famous' && last && 'pair' in last && last.pair[0].key === 'outline') last.pair.push(sec);
        else out.push({ pair: [sec] });
      } else if (last && 'blocks' in last) last.blocks.push(b);
      else out.push({ blocks: [b], from: n });
    });
    return out;
  });

  let order = $derived(theIndex()?.parts ?? []);
  let here = $derived(order.findIndex((p) => p.id === id));
  let book = $derived(part?.nr ? part.nr - 1 : null);
  let read = $derived.by(() => {
    if (book === null) return null;
    const done = chaptersOf(store.done);
    const b = BOOKS[book];
    return { n: b.words.filter((_, i) => done.has(b.start + i)).length, of: b.words.length };
  });

  // ---- Where one is on the page
  let now = $state('');
  let waiting = false;
  function follow() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      if (!part) return;
      // The section at the top is the one being read. Towards the end the line moves down, so the last ones get their turn.
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      const line = Math.max(180, innerHeight - rest);
      let at = '';
      for (const s of secs) if ((document.getElementById(s.anchor)?.getBoundingClientRect().top ?? 1e9) < line) at = s.anchor;
      if (at === now) return;
      now = at;
      const sec = secs.find((s) => s.anchor === at);
      rememberPlace({ id, anchor: at, heading: sec ? plain(sec.x) : '' });
    });
  }

  /** "#god", "#b12" or "#p34", the first one on this page of the printed book. */
  function find(hash: string): Element | null {
    const page = /^p(\d+)$/.exec(hash);
    if (!page) return document.getElementById(hash);
    const all = [...document.querySelectorAll<HTMLElement>('article [data-page]')];
    return all.find((e) => Number(e.dataset.page) >= Number(page[1])) ?? null;
  }
  /** What was searched for is marked on the page, where the browser can do that without changing the text. */
  function mark(words: string) {
    const css = CSS as { highlights?: Map<string, unknown> };
    css.highlights?.delete('found');
    if (!words || !css.highlights) return;
    const ranges: Range[] = [];
    const walk = document.createTreeWalker(document.querySelector('article')!, NodeFilter.SHOW_TEXT);
    const wanted = [words, ...words.split(/\s+/)].map((w) => w.toLocaleLowerCase('de')).filter((w) => w.length > 1);
    while (walk.nextNode()) {
      const text = walk.currentNode.textContent!.toLocaleLowerCase('de');
      for (const w of wanted)
        for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + w.length)) {
          const r = new Range();
          r.setStart(walk.currentNode, i);
          r.setEnd(walk.currentNode, i + w.length);
          ranges.push(r);
        }
    }
    const Highlight = (globalThis as unknown as { Highlight: new (...r: Range[]) => unknown }).Highlight;
    css.highlights.set('found', new Highlight(...ranges));
  }
  // Derived, so closing a sheet does not jump back to where the address once led.
  let hash = $derived(route.hash);
  let words = $derived(route.search.get('q') ?? '');
  $effect(() => {
    if (!part) return;
    void [hash, words];
    void tick().then(() => {
      // For keyboard and screen reader the page begins at its title, as elsewhere (see App.svelte).
      if (document.activeElement === document.body) document.querySelector<HTMLElement>('article h1')?.focus({ preventScroll: true });
      mark(words);
      if (hash) find(hash)?.scrollIntoView();
      follow();
    });
    return () => mark('');
  });
  $effect(() => {
    if (part && !now) rememberPlace({ id, anchor: '', heading: '' });
  });
</script>

<svelte:window onscroll={follow} />

{#snippet section(s: Section & { anchor: string })}
  {const Icon = $derived(ICONS[s.key] ?? BookOpen)}
  <section id={s.anchor} data-page={s.pg}>
    <h2><Icon /><span><LibraryText x={s.x} /></span>{#if s.pg}<small>S. {s.pg}</small>{/if}</h2>
    <LibraryBlocks blocks={s.blocks} />
  </section>
{/snippet}

<a class="link back" href="/library"><ChevronLeft />{store.me?.library?.name}{#if theIndex()}{' '}von {theIndex()?.author}{/if}</a>
{#if failed}
  <h1 tabindex="-1">Das ist gerade nicht da</h1>
  <p class="wrong" role="alert">{failed}</p>
{:else if !part}
  <div class="ghost" aria-hidden="true"></div>
{:else}
  <div class={['page', { alone: !secs.length }]}>
    {#if secs.length > 1}
      <button class="where" onclick={() => openSheet({ kind: 'library', part: id, now })}><List /><span>{now ? plain(secs.find((s) => s.anchor === now)?.x ?? '') : 'Abschnitte'}</span><small>{now ? `${secs.findIndex((s) => s.anchor === now) + 1} von ${secs.length}` : `${secs.length}`}</small></button>
    {/if}
    <article lang="de">
      {#if cover}
        <figure class="cover">
          <img src={imageUrl(cover.src)} alt={cover.alt} width={cover.px[0]} height={cover.px[1]} decoding="async" />
          <figcaption><LibraryText x={cover.cap} /></figcaption>
        </figure>
      {/if}
      <header>
        <h1 tabindex="-1">{plain(part.title)}</h1>
        <p class="soft">{part.nr ? `Buch ${part.nr} von 66, ` : ''}{part.pages[0] < 1 ? 'Umschlag und die ersten Seiten' : part.pages[0] === part.pages[1] ? `Seite ${part.pages[0]}` : `Seiten ${part.pages[0]} bis ${part.pages[1]}`}</p>
        {#if part.light || part.facts}
          <dl>
            {#if part.light}<div><dt>{part.kind === 'book' ? 'Verständlichkeit' : 'Durchschnittliche Verständlichkeit'}</dt><dd><Bulbs n={part.light} /></dd></div>{/if}
            {#if part.minutes}<div><dt>Lesedauer</dt><dd>{part.minutes}</dd></div>{/if}
            {#each part.facts ?? [] as [what, value, ...rest] (what)}<div><dt><LibraryText x={what} /></dt><dd><LibraryText x={value} />{#each rest as r, i (i)}<small><LibraryText x={r} /></small>{/each}</dd></div>{/each}
            {#if read && book !== null}
              <div><dt>Bereits gelesen</dt><dd><button class="with" onclick={() => openSheet({ kind: 'book', book: book! })}>{read.n} von {read.of} {read.of === 1 ? 'Kapitel' : 'Kapiteln'}</button></dd></div>
            {/if}
          </dl>
        {/if}
      </header>
      {#each rows as r, i (i)}
        {#if 'pair' in r}<div class={{ pair: r.pair.length > 1 }}>{#each r.pair as s (s.anchor)}{@render section(s)}{/each}</div>
        {:else}<div class="loose" data-page={r.blocks[0].pg}><LibraryBlocks blocks={r.blocks} anchors={r.from} /></div>{/if}
      {/each}
      {#if part.notes?.length}
        <section id="notes" class="notes">
          <h2><span>Fußnoten</span></h2>
          <ol>{#each part.notes as n (n.n + n.pg)}<li id="note-{n.n}"><span class="n">{n.n}</span><p><LibraryText x={n.x} /></p></li>{/each}</ol>
        </section>
      {/if}
    </article>
    {#if secs.length > 1}
      <nav aria-label="Abschnitte">
        {#each secs as s (s.anchor)}<button class={{ now: s.anchor === now }} aria-current={s.anchor === now ? 'true' : undefined} onclick={() => document.getElementById(s.anchor)?.scrollIntoView()}>{plain(s.x)}</button>{/each}
      </nav>
    {/if}
  </div>
  {#if here >= 0}
    <div class="turn">
      {#if order[here - 1]}<a href="/library/{order[here - 1].id}"><ChevronLeft /><span><small>Davor</small>{order[here - 1].title}</span></a>{/if}
      {#if order[here + 1]}<a class="next" href="/library/{order[here + 1].id}"><span><small>Danach</small>{order[here + 1].title}</span><ChevronRight /></a>{/if}
    </div>
  {/if}
{/if}

<style>
  .back {
    margin: -6px 0 6px -4px;
    text-decoration: none;
    color: var(--soft);
  }
  .ghost {
    height: 60vh;
    border-radius: 20px;
  }
  .page {
    max-width: 720px;
  }
  article {
    background: var(--paper);
    border-radius: 20px;
    padding: 20px 18px 26px;
  }
  .cover {
    margin: -20px -18px 20px;
  }
  .cover img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 20px 20px 0 0;
    background: var(--hush);
  }
  figcaption {
    padding: 9px 18px 0;
    font-size: 15px;
    line-height: 1.4;
    color: var(--soft);
    white-space: pre-line;
  }
  h1 {
    overflow-wrap: break-word;
    hyphens: auto;
  }
  header p {
    margin-top: 6px;
  }
  dl {
    margin-top: 14px;
  }
  dl div {
    display: grid;
    grid-template-columns: minmax(130px, 0.42fr) 1fr;
    gap: 14px;
    padding: 9px 0;
    border-top: 1px solid var(--line);
    line-height: 1.4;
  }
  dt {
    color: var(--soft);
  }
  dd small {
    display: block;
    font-size: 15px;
    color: var(--soft);
  }
  .with {
    text-decoration: underline;
    text-decoration-color: var(--field);
    text-underline-offset: 4px;
    padding: 8px 0;
    margin: -8px 0;
  }
  section,
  .loose {
    padding-top: 34px;
    /* In addition to what app.css leaves free at the top. A section has room of its own above its title. */
    scroll-margin-top: 6px;
  }
  .loose {
    padding-top: 22px;
  }
  .loose :global([id]),
  .notes li {
    scroll-margin-top: 40px;
  }
  .loose > :global(:first-child) {
    margin-top: 0;
  }
  .loose > :global(:last-child),
  section > :global(:last-child) {
    margin-bottom: 0;
  }
  section h2 {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    font-size: 21px;
    margin-bottom: 13px;
  }
  section h2 > :global(svg) {
    color: var(--accent-text);
    margin-top: 2.5px;
  }
  section h2 span {
    flex: 1;
  }
  section h2 small {
    font-size: 15px;
    font-weight: 400;
    color: var(--soft);
    white-space: nowrap;
    line-height: 26px;
  }
  .notes {
    margin-top: 34px;
    border-top: 1px solid var(--line);
    padding-top: 24px;
  }
  .notes li {
    display: flex;
    gap: 12px;
    font-size: 15.5px;
    line-height: 1.5;
    padding-block: 7px;
  }
  .notes p {
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .n {
    flex: none;
    min-width: 20px;
    font-weight: 620;
    color: var(--accent-text);
  }
  /* Says where one is, and leads to the other sections. */
  .where {
    position: sticky;
    top: var(--bar);
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    min-height: 48px;
    padding: 0 16px;
    margin-bottom: 10px;
    border-radius: 15px;
    background: var(--paper);
    box-shadow: 0 0 0 1px var(--line), 0 6px 0 6px var(--ground), 0 -8px 0 6px var(--ground);
    font-weight: 600;
  }
  .where span {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .where small {
    color: var(--soft);
    font-weight: 400;
    font-size: 15px;
    white-space: nowrap;
  }
  nav {
    display: none;
  }
  .turn {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    max-width: 720px;
    margin-top: 14px;
  }
  .turn a {
    flex: 1 1 0;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 62px;
    padding: 10px 12px;
    border-radius: 16px;
    background: var(--paper);
    text-decoration: none;
    font-weight: 600;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .turn .next {
    text-align: end;
    justify-content: flex-end;
  }
  .turn small {
    display: block;
    font-weight: 400;
    font-size: 15px;
    color: var(--soft);
  }
  :global(::highlight(found)) {
    background-color: color-mix(in oklab, #f2b632 55%, transparent);
  }
  @media (min-width: 700px) {
    article {
      padding: 28px 32px 36px;
    }
    .cover {
      margin: -28px -32px 24px;
    }
    figcaption {
      padding-inline: 32px;
    }
    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
    }
  }
  @media (min-width: 900px) {
    .where {
      top: 8px;
    }
    section,
    .loose {
      scroll-margin-top: -40px;
    }
    .loose :global([id]),
    .notes li {
      scroll-margin-top: 0;
    }
  }
  @media (min-width: 1100px) {
    .page:not(.alone) {
      max-width: none;
      display: grid;
      grid-template-columns: minmax(0, 720px) minmax(200px, 270px);
      gap: 30px;
      align-items: start;
    }
    .where {
      display: none;
    }
    nav {
      display: grid;
      position: sticky;
      top: 26px;
      gap: 2px;
    }
    nav button {
      padding: 8px 12px;
      border-radius: 11px;
      text-align: start;
      color: var(--soft);
      line-height: 1.3;
      font-size: 16px;
    }
    nav button:hover {
      color: var(--ink);
    }
    nav button.now {
      background: var(--paper);
      color: var(--ink);
      font-weight: 620;
    }
    section,
    .loose {
      scroll-margin-top: -80px;
    }
    .loose :global([id]),
    .notes li {
      scroll-margin-top: -40px;
    }
  }
</style>
