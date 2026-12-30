<script lang="ts">
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Check from '@lucide/svelte/icons/check';
  import Help from '@lucide/svelte/icons/circle-question-mark';
  import LibraryBig from '@lucide/svelte/icons/library-big';
  import Play from '@lucide/svelte/icons/play';
  import { BOOKS, booksOf, DAYS } from '../../shared/plan.ts';
  import { dayDate } from '../lib/schedule.svelte.ts';
  import { bibleLink, chapterUrl, videoFor } from '../lib/bible.ts';
  import { today } from '../lib/clock.svelte.ts';
  import { list, minutes } from '../lib/format.ts';
  import { closeSheet, navigate } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Chapters from './Chapters.svelte';
  import Sheet from './Sheet.svelte';

  let { id }: { id: number } = $props();
  let day = $derived(DAYS[id]);
  let on = $derived(store.done.has(id));
  let readOn = $derived(store.ticks.get(id)?.[3]);
  let video = $derived(store.prefs.videos ? videoFor(day) : null);
  let readers = $derived(store.mates.filter((m) => store.matesDone.get(m.id)?.has(id)).map((m) => m.name));
  let url = $derived(chapterUrl(store.prefs, day.chapters[0]));
  let result = $derived(store.quiz.get(id));
  let reading = $derived(store.reading?.day === id);

  function start() {
    store.start({ day });
    setTimeout(() => navigate('/'), 60);
  }
  let marked = false;
  function mark() {
    // The second tap of a hasty one would take the mark back at once.
    if (marked) return;
    marked = true;
    const next = !on;
    // The message outlives the sheet, so it must not ask it which reading it was.
    const { id: which, title } = day;
    closeSheet();
    store.tick(which, next);
    if (next) toast(`${title} gelesen`, { action: { label: 'Rückgängig', run: () => store.tick(which, false) } });
  }
  const spoken = (key: string) => new Date(key + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
</script>

<Sheet title={day.title} big>
  {#snippet sub()}{dayDate(day)}, etwa {minutes(day.minutes)}{/snippet}

  {#if url}
    <h3>Kapitel öffnen</h3>
    <Chapters chapters={day.chapters} />
  {/if}
  <p class="soft who">
    {#if on && readOn}Du hast das {readOn === today().key ? 'heute' : `am ${spoken(readOn)}`} gelesen{readers.length ? `, ${list(readers)} auch` : ''}
    {:else if readers.length}{list(readers)} {readers.length === 1 ? 'hat' : 'haben'} das schon gelesen
    {:else if store.mates.length}Aus deiner Gruppe hat das noch niemand gelesen{/if}
  </p>
  <div class="more">
    {#if video}<a class="link" href={video.url} target="_blank" rel="noopener noreferrer"><Play />Überblick zu {video.about} ansehen</a>{/if}
    {#if store.prefs.quiz}<a class="link" href="/quiz/{id}"><Help />{result ? `Quiz wiederholen, ${result[1]} von ${result[2]} waren richtig` : 'Vier Fragen zu dieser Lesung'}</a>{/if}
    {#if store.me?.library}{#each booksOf(day) as b (b)}<a class="link" href="/library/{BOOKS[b].code.toLowerCase()}"><LibraryBig />{BOOKS[b].name} im {store.me.library.name}</a>{/each}{/if}
  </div>
  <div class="acts">
    {#if on}
      <button class="btn wide" onclick={mark}>Doch nicht gelesen</button>
    {:else}
      {#if !reading}
        {#if url}<a class="btn main" {...bibleLink(url)} onclick={start}><BookOpen />Jetzt lesen</a>
        {:else}<button class="btn main" onclick={start}><BookOpen />Jetzt lesen</button>{/if}
      {/if}
      <button class="btn" onclick={mark}><Check />Gelesen</button>
    {/if}
  </div>
</Sheet>

<style>
  .who {
    margin: 16px 0 6px;
  }
  .who:empty {
    display: none;
  }
  .more {
    display: grid;
    justify-items: start;
  }
  .acts {
    margin-top: 16px;
  }
</style>
