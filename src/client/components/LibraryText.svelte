<script lang="ts" module>
  import { findReferences, spokenPlace, type Piece } from '../lib/references.ts';

  type Node = Piece[] | { tag: 'b' | 'i' | 'a' | 'f'; kids: Node[]; text: string };
  const plainText = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  /** Only the four tags have a meaning. Anything else is shown as it stands there, never as HTML. */
  function parse(x: string): Node[] {
    const root: Node[] = [];
    const open: { tag: 'b' | 'i' | 'a' | 'f'; kids: Node[]; text: string }[] = [];
    for (const s of x.split(/(<\/?[biaf]>)/)) {
      const m = /^<(\/?)([biaf])>$/.exec(s);
      if (!m) {
        if (!s) continue;
        const text = plainText(s);
        for (const o of open) o.text += text;
        (open.at(-1)?.kids ?? root).push(open.some((o) => o.tag === 'a') ? [{ text }] : findReferences(text));
      } else if (!m[1]) {
        const node = { tag: m[2] as 'b', kids: [], text: '' };
        (open.at(-1)?.kids ?? root).push(node);
        open.push(node);
      } else open.pop();
    }
    return root;
  }
  const address = (text: string) => (/^https?:\/\//.test(text) ? text : /^[^\s@/]+@[^\s@/]+$/.test(text) ? `mailto:${text}` : `https://${text}`);
</script>

<script lang="ts">
  import { bibleLink, chapterUrl } from '../lib/bible.ts';
  import { partOnPage, theIndex } from '../lib/library.svelte.ts';
  import { store } from '../lib/store.svelte.ts';

  /** Text from the library. Places of the Bible open in the chosen Bible, page numbers lead to their page. */
  let { x }: { x: string } = $props();
  let nodes = $derived(parse(x));
</script>

{#snippet show(list: Node[])}
  {#each list as n, i (i)}{#if Array.isArray(n)}{#each n as p, j (j)}{@render piece(p)}{/each}{:else if n.tag === 'b'}<b>{@render show(n.kids)}</b>{:else if n.tag === 'i'}<i>{@render show(n.kids)}</i>{:else if n.tag === 'a'}<a class="web" href={address(n.text)} target="_blank" rel="noopener noreferrer">{n.text}</a>{:else}<sup><a href="#note-{n.text}" aria-label="Fußnote {n.text}">{n.text}</a></sup>{/if}{/each}
{/snippet}
{#snippet piece(p: Piece)}
  {#if p.chapter !== undefined}
    {const url = $derived(chapterUrl(store.prefs, p.chapter, p.verses))}
    {#if url}<a class="place" {...bibleLink(url)} aria-label={spokenPlace(p.chapter, p.verses)}>{p.text}</a>{:else}{p.text}{/if}
  {:else if p.page !== undefined}
    {const part = $derived(partOnPage(p.page))}
    {#if part}<a class="place" href="/library/{part.id}#p{p.page}">{p.text}</a>{:else}{p.text}{/if}
  {:else if p.nr !== undefined}
    {const part = $derived(theIndex()?.parts.find((e) => e.nr === p.nr))}
    {#if part}<a class="place" href="/library/{part.id}">{p.text}</a>{:else}{p.text}{/if}
  {:else}{p.text}{/if}
{/snippet}

{@render show(nodes)}

<style>
  .place {
    white-space: nowrap;
    text-decoration-color: var(--line);
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3.5px;
    color: var(--accent-text);
  }
  .web {
    color: var(--accent-text);
    overflow-wrap: anywhere;
  }
  sup {
    line-height: 0;
    font-size: 0.72em;
  }
  sup a {
    color: var(--accent-text);
    text-decoration: none;
    padding: 8px 4px;
    margin: -8px -2px;
    font-weight: 600;
  }
  @media (hover: hover) {
    .place:hover {
      text-decoration-color: currentColor;
    }
  }
</style>
