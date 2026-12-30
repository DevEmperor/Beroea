<script lang="ts">
  import { imageUrl, loadCloud, type Block, type Item } from '../lib/library.svelte.ts';
  import LibraryChart from './LibraryChart.svelte';
  import LibraryText from './LibraryText.svelte';
  import LibraryTime from './LibraryTime.svelte';
  import Self from './LibraryBlocks.svelte';

  /** Everything but sections. `anchors`: number of the first block, for links to a single one. */
  let { blocks, anchors }: { blocks: Block[]; anchors?: number } = $props();
</script>

{#snippet bullets(items: Item[])}
  <ul>
    {#each items as it, i (i)}
      <li>{#if typeof it === 'string'}<LibraryText x={it} />{:else}<LibraryText x={it.x} />{@render bullets(it.ul)}{/if}</li>
    {/each}
  </ul>
{/snippet}

{#each blocks as b, i (i)}
  {const id = $derived(anchors === undefined ? undefined : `b${anchors + i}`)}
  {#if b.k === 'p'}<p {id} class={{ centre: b.c }}><LibraryText x={b.x} /></p>
  {:else if b.k === 'h'}<h2 {id} class={{ centre: b.c }}><LibraryText x={b.x} /></h2>
  {:else if b.k === 'by'}<p {id} class={['by', { centre: b.c }]}><LibraryText x={b.x} /></p>
  {:else if b.k === 'sign'}<p {id} class="sign">{b.x}</p>
  {:else if b.k === 'ul'}<div {id}>{@render bullets(b.items)}</div>
  {:else if b.k === 'quote'}<blockquote {id}><Self blocks={b.blocks} /></blockquote>
  {:else if b.k === 'img'}
    <figure {id}>
      <img src={imageUrl(b.src)} alt={b.alt} width={b.px[0]} height={b.px[1]} loading="lazy" decoding="async" />
      {#if b.cap}<figcaption><LibraryText x={b.cap} /></figcaption>{/if}
    </figure>
  {:else if b.k === 'cloud'}
    <div class="cloud" {id} style:aspect-ratio="{b.w} / {b.h}" role="img" aria-label="Wortwolke, die größten zuerst: {b.words.join(', ')}">
      {#await loadCloud(b.src) then c}
        <svg viewBox="0 0 {c.w} {c.h}" aria-hidden="true">{#each c.paths as [ink, d], n (n)}<path class={ink} {d} />{/each}</svg>
      {:catch}<p class="soft">Ohne Verbindung ist die Wortwolke nicht da</p>{/await}
    </div>
  {:else if b.k === 'time'}<div {id}><LibraryTime line={b.line} items={b.items} marks={b.marks} /></div>
  {:else if b.k === 'chart'}<div {id}><LibraryChart x={b.x} axis={b.axis} rows={b.rows} note={b.note} /></div>{/if}
{/each}

<style>
  p,
  li {
    line-height: 1.56;
    white-space: pre-line;
    text-wrap: pretty;
    overflow-wrap: break-word;
    hyphens: auto;
  }
  p + p,
  p + div,
  div + p,
  div + div {
    margin-top: 0.8em;
  }
  h2 {
    font-size: 22px;
    margin: 1.3em 0 0.5em;
    white-space: pre-line;
  }
  h2:first-child {
    margin-top: 0;
  }
  .centre {
    text-align: center;
  }
  .by {
    color: var(--soft);
    text-align: end;
    margin-top: 0.5em;
    hyphens: none;
  }
  .by.centre {
    text-align: center;
  }
  .sign {
    font-size: 22px;
    font-style: italic;
    margin-top: 0.8em;
  }
  ul {
    display: grid;
    gap: 9px;
  }
  li {
    position: relative;
    padding-inline-start: 19px;
  }
  li::before {
    content: '';
    position: absolute;
    left: 3px;
    top: 0.65em;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent-shape);
  }
  li ul {
    margin-top: 8px;
  }
  li li::before {
    background: none;
    box-shadow: inset 0 0 0 1.5px var(--accent-shape);
  }
  blockquote {
    margin: 26px 0;
    padding: 18px 20px;
    border-radius: 18px;
    background: var(--raise);
  }
  figure {
    margin: 22px 0;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 16px;
    background: var(--hush);
  }
  figcaption {
    margin-top: 9px;
    font-size: 15px;
    line-height: 1.4;
    color: var(--soft);
    white-space: pre-line;
  }
  .cloud {
    display: grid;
    margin-bottom: 18px;
  }
  .cloud svg {
    width: 100%;
    height: 100%;
  }
  /* The five inks of the word clouds. On dark paper each is as much lighter as it was darker. */
  .a {
    fill: #47869a;
  }
  .b {
    fill: #84a4b8;
  }
  .c {
    fill: #857a69;
  }
  .d {
    fill: #665f52;
  }
  .e {
    fill: #ad9e88;
  }
  :global([data-theme='dark']) .a {
    fill: #6db6cd;
  }
  :global([data-theme='dark']) .b {
    fill: #a5c4d6;
  }
  :global([data-theme='dark']) .c {
    fill: #b0a48f;
  }
  :global([data-theme='dark']) .d {
    fill: #cbc2b2;
  }
  :global([data-theme='dark']) .e {
    fill: #998c78;
  }
</style>
