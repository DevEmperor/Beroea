<script lang="ts" module>
  export type Option<T> = { value: T; label: string; /** In a list with several columns, where the heading says the rest: "Jan" */ short?: string; group?: string; /** Column of the first one of a group, from 0 */ at?: number };
</script>

<script lang="ts" generics="T extends string | number">
  import Check from '@lucide/svelte/icons/check';
  import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
  import { tick } from 'svelte';
  import { zoom } from '../lib/size.ts';

  /**
   * A choice from a list, in place of the system's <select>. Works as one does: the focus stays on the
   * field, arrows, Home, End and typing move through the list, Enter takes, Escape closes. With `columns`
   * the choices stand side by side, as months of a year or quarters of an hour do.
   */
  let {
    options,
    value,
    change,
    label,
    columns = 1,
  }: { options: Option<T>[]; value: T; change: (v: T) => void; label: string; columns?: number } = $props();

  const id = $props.id();
  /** A line of the list with its gap */
  const LINE = 46;
  /** Safari before 17 has no popovers. It keeps the field of the system. */
  const own = 'popover' in HTMLElement.prototype;

  let field = $state<HTMLButtonElement>();
  let list = $state<HTMLDivElement>();
  let open = $state(false);
  let active = $state(0);
  /** Moved with the keyboard: only then the chosen one needs a ring to show where one stands. */
  let keyed = $state(false);
  let up = $state(false);
  /** What the list needs to show everything on one line each, measured when it opens. */
  let needs = { width: 0, height: 0 };

  let chosen = $derived(options.findIndex((o) => o.value === value));
  let groups = $derived.by(() => {
    const all: { name: string | undefined; items: { o: Option<T>; i: number }[] }[] = [];
    options.forEach((o, i) => {
      if (!all.length || all.at(-1)!.name !== o.group) all.push({ name: o.group, items: [] });
      all.at(-1)!.items.push({ o, i });
    });
    return all;
  });

  // Set directly, not through the state: the size has to be known before the place can be. offsetWidth,
  // because the list still grows into its size at that moment.
  function measure() {
    if (!field || !list) return;
    const room = document.documentElement.clientWidth / zoom() - 16;
    Object.assign(list.style, { height: 'auto', width: columns > 1 ? '264px' : 'max-content' });
    const width = Math.min(room, Math.max(columns > 1 ? 264 : 210, list.offsetWidth + 1, field.offsetWidth));
    list.style.width = `${width}px`;
    needs = { width, height: list.offsetHeight };
  }
  function put() {
    if (!field || !list) return;
    // The place comes in pixels of the window, the list is placed in those of the page.
    const [z, at] = [zoom(), field.getBoundingClientRect()];
    const r = { left: at.left / z, right: at.right / z, top: at.top / z, bottom: at.bottom / z };
    const [w, h] = [document.documentElement.clientWidth / z, innerHeight / z];
    const wanted = Math.min(needs.height, columns > 1 ? 350 : 480);
    const [below, above] = [h - r.bottom - 14, r.top - 14];
    up = below < wanted && above > below;
    let height = Math.min(wanted, up ? above : below);
    // Half a line at the end says that it goes on.
    if (height < needs.height) height = Math.floor((height - 30) / LINE) * LINE + 30;
    const left = r.left + r.right < w ? r.left : r.right - needs.width;
    Object.assign(list.style, { height: `${height}px`, left: `${Math.max(8, Math.min(left, w - needs.width - 8))}px`, top: `${up ? r.top - height - 6 : r.bottom + 6}px` });
  }
  const show = (i: number, block: ScrollLogicalPosition = 'nearest') => list?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block });

  /** Runs before the list is painted for the first time. */
  function opening(e: ToggleEvent) {
    open = e.newState === 'open';
    if (!open) return;
    active = Math.max(0, chosen);
    keyed = false;
    requestAnimationFrame(async () => {
      measure();
      put();
      await tick();
      // Only the list scrolls, not the page behind it.
      const el = list?.querySelector<HTMLElement>(`[data-i="${active}"]`);
      if (el && list) list.scrollTop = el.offsetTop - (list.clientHeight - el.offsetHeight) / 2;
    });
  }
  /** Also reports the one that was chosen before: to keep it is an answer too. */
  function take(i: number) {
    list?.hidePopover();
    if (options[i]) change(options[i].value);
  }
  function move(to: number) {
    active = Math.min(options.length - 1, Math.max(0, to));
    keyed = true;
    void tick().then(() => show(active));
  }

  let typed = '';
  let typedAt = 0;
  function find(key: string) {
    const now = Date.now();
    typed = now - typedAt < 700 ? typed + key : key;
    typedAt = now;
    const from = typed.length > 1 ? active : active + 1;
    const n = options.length;
    for (let k = 0; k < n; k++) if (options[(from + k) % n].label.toLocaleLowerCase('de').startsWith(typed)) return move((from + k) % n);
  }
  function key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!open) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      return void list?.showPopover();
    }
    const steps: Record<string, number> = { ArrowDown: columns, ArrowUp: -columns, PageDown: columns * 4, PageUp: columns * -4, ...(columns > 1 ? { ArrowRight: 1, ArrowLeft: -1 } : {}) };
    if (e.key in steps) move(Math.abs(steps[e.key]) === columns && !options[active + steps[e.key]] ? active : active + steps[e.key]);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(options.length - 1);
    else if (e.key === 'Enter' || (e.key === ' ' && Date.now() - typedAt > 700)) take(active);
    else if (e.key === 'Tab') return void list?.hidePopover();
    else if (e.key.length === 1) find(e.key.toLocaleLowerCase('de'));
    else return;
    e.preventDefault();
  }

  // The page can still be scrolled or turned while the list is open: it stays at its field.
  $effect(() => {
    if (!open) return;
    const follow = (e: Event) => e.target !== list && put();
    // iPhones before 18.3 do not close it by themselves.
    const beside = (e: Event) => !list!.contains(e.target as Node) && !field!.contains(e.target as Node) && list!.hidePopover();
    addEventListener('scroll', follow, { capture: true, passive: true });
    const turn = () => (measure(), put());
    addEventListener('resize', turn);
    document.addEventListener('pointerdown', beside);
    return () => {
      removeEventListener('scroll', follow, { capture: true });
      removeEventListener('resize', turn);
      document.removeEventListener('pointerdown', beside);
    };
  });
</script>

{#if own}
  <button
    type="button"
    class="choice"
    bind:this={field}
    role="combobox"
    aria-label={label}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls="{id}-list"
    aria-activedescendant={open ? `${id}-${active}` : undefined}
    popovertarget="{id}-list"
    onkeydown={key}
  >
    <span>{options[chosen]?.label ?? ''}</span><ChevronsUpDown />
  </button>
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div
    popover="auto"
    id="{id}-list"
    role="listbox"
    aria-label={label}
    bind:this={list}
    class={['choices', { up, grid: columns > 1, keyed }]}
    style:--columns={columns}
    onbeforetoggle={opening}
  >
    {#each groups as g, k (k)}
      <div role="group" aria-label={g.name}>
        {#if g.name}<p aria-hidden="true">{g.name}</p>{/if}
        <div class="items">
          {#each g.items as { o, i }, n (o.value)}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
            <div
              role="option"
              id="{id}-{i}"
              data-i={i}
              aria-selected={i === chosen}
              aria-label={o.label}
              class={{ active: i === active }}
              style:grid-column-start={n === 0 && o.at ? o.at + 1 : undefined}
              onclick={() => take(i)}
              onpointermove={(e) => e.pointerType === 'mouse' && (active = i)}
            >
              <span>{o.short ?? o.label}</span>{#if columns === 1 && i === chosen}<Check />{/if}
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
{:else}
  <select aria-label={label} onchange={(e) => change(options[e.currentTarget.selectedIndex].value)}>
    {#each options as o (o.value)}<option selected={o.value === value}>{o.label}</option>{/each}
  </select>
{/if}

<style>
  .choice {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 44px;
    max-width: 100%;
    padding: 0 9px 0 13px;
    border: 1px solid var(--field);
    border-radius: 11px;
    background: var(--paper);
    text-align: start;
    cursor: pointer;
    transition:
      border-color 0.2s,
      box-shadow 0.2s,
      background-color 0.2s;
  }
  :global(:root[data-theme='dark']) .choice {
    background: var(--raise);
  }
  .choice :global(svg) {
    flex: none;
    width: 17px;
    height: 17px;
    color: var(--soft);
  }
  .choice[aria-expanded='true'],
  .choice:focus-visible {
    outline: 0;
    border-color: var(--accent-text);
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--accent) 22%, transparent);
  }
  .choices {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 6px;
    border: 0;
    border-radius: 17px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--float);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--field) transparent;
    transform-origin: 80% 0;
  }
  .choices.up {
    transform-origin: 80% 100%;
  }
  :global(:root[data-theme='dark']) .choices {
    background: var(--raise);
  }
  .choices:popover-open {
    animation: unfold 0.22s var(--out);
  }
  @keyframes unfold {
    from {
      opacity: 0;
      transform: scale(0.94) translateY(-6px);
    }
  }
  .items {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: 2px;
  }
  p {
    position: sticky;
    top: -6px;
    z-index: 1;
    padding: 11px 10px 5px;
    background: inherit;
    font-size: 15px;
    font-weight: 650;
    color: var(--soft);
  }
  [role='group'] {
    background: inherit;
  }
  [role='option'] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 44px;
    padding: 6px 10px;
    border-radius: 11px;
    cursor: pointer;
    scroll-margin: 40px 0 8px;
  }
  .grid [role='option'] {
    justify-content: center;
    padding-inline: 4px;
  }
  [role='option'] :global(svg) {
    flex: none;
    width: 19px;
    height: 19px;
    color: var(--accent-text);
  }
  [role='option'].active {
    background: var(--hush);
  }
  [aria-selected='true'] {
    font-weight: 650;
  }
  .grid [aria-selected='true'] {
    background: var(--accent);
    color: var(--on-accent);
  }
  .grid.keyed [aria-selected='true'].active {
    box-shadow:
      0 0 0 2px var(--paper),
      0 0 0 4px var(--accent-text);
  }
</style>
