<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import impressum from '../../../legal/impressum.md?raw';
  import datenschutz from '../../../legal/datenschutz.md?raw';
  import { back } from '../lib/router.svelte.ts';

  let { page }: { page: 'impressum' | 'datenschutz' } = $props();

  type Piece = { t: 'text' | 'b' | 'code' | 'br'; s: string } | { t: 'a'; s: string; href: string };
  type Block = { kind: 'h1' | 'h2' | 'p'; pieces: Piece[] } | { kind: 'ul'; items: Piece[][] };

  /** The little Markdown these two texts use. */
  function inline(s: string): Piece[] {
    const out: Piece[] = [];
    for (const m of s.matchAll(/\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)|\\\n|([^*`[\\]+|[*`[\\])/g)) {
      if (m[1]) out.push({ t: 'b', s: m[1] });
      else if (m[2]) out.push({ t: 'code', s: m[2] });
      else if (m[3]) out.push({ t: 'a', s: m[3], href: m[4] });
      else if (m[0] === '\\\n') out.push({ t: 'br', s: '' });
      else out.push({ t: 'text', s: m[0].replace(/\n/g, ' ') });
    }
    return out;
  }
  let blocks = $derived(
    (page === 'impressum' ? impressum : datenschutz)
      .trim()
      .split(/\n\n+/)
      .map((b): Block => {
        if (b.startsWith('## ')) return { kind: 'h2', pieces: inline(b.slice(3)) };
        if (b.startsWith('# ')) return { kind: 'h1', pieces: inline(b.slice(2)) };
        if (b.startsWith('- ')) return { kind: 'ul', items: b.slice(2).split(/\n- /).map((i) => inline(i.replace(/\n +/g, ' '))) };
        return { kind: 'p', pieces: inline(b) };
      }),
  );
</script>

{#snippet text(pieces: Piece[])}
  {#each pieces as p, i (i)}{#if p.t === 'b'}<b>{p.s}</b>{:else if p.t === 'code'}<code>{p.s}</code>{:else if p.t === 'br'}<br />{:else if p.t === 'a'}<a href={p.href} target={p.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{p.s}</a>{:else}{p.s}{/if}{/each}
{/snippet}

<article>
  <button class="link" onclick={() => back('/')}><ArrowLeft />Zurück</button>
  {#each blocks as b, i (i)}
    {#if b.kind === 'h1'}<h1 tabindex="-1">{@render text(b.pieces)}</h1>
    {:else if b.kind === 'h2'}<h2>{@render text(b.pieces)}</h2>
    {:else if b.kind === 'ul'}<ul>{#each b.items as item, j (j)}<li>{@render text(item)}</li>{/each}</ul>
    {:else}<p>{@render text(b.pieces)}</p>{/if}
  {/each}
</article>

<style>
  article {
    max-width: 680px;
    margin: 0 auto;
    padding: 14px 18px 60px;
    overflow-wrap: break-word;
  }
  h1 {
    margin: 14px 0 20px;
    hyphens: auto;
  }
  h2 {
    font-size: 21px;
    margin: 32px 0 8px;
  }
  p,
  li {
    margin-bottom: 12px;
    text-wrap: pretty;
  }
  ul {
    list-style: disc;
    padding-inline-start: 1.2em;
  }
  a {
    text-underline-offset: 3px;
    text-decoration-color: var(--field);
  }
  code {
    font-size: 0.92em;
  }
</style>
