<script lang="ts">
  import LibraryBig from '@lucide/svelte/icons/library-big';
  import type { AdminUser } from '../../shared/types.ts';
  import { clock } from '../lib/clock.svelte.ts';
  import { when } from '../lib/format.ts';
  import { openSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import Avatar from './Avatar.svelte';

  /** One account in a list. `note` stands in place of when it was last used for reading. */
  let { user, note }: { user: AdminUser; note?: string } = $props();
  let state = $derived(note ?? (!user.verified ? 'nicht bestätigt' : user.last ? `zuletzt ${when(user.last, clock.real)}` : 'hat noch nichts gelesen'));
</script>

<li>
  <button onclick={() => openSheet({ kind: 'admin-user', user: user.id })}>
    <Avatar name={user.name} color={user.color} picture={user.picture} size={42} />
    <span class="words"><b>{user.name}{#if user.library}<LibraryBig role="img" aria-label={store.me?.library?.name ?? 'Freigeschaltet'} />{/if}</b><small class="mail">{user.email}</small></span>
    <span class="state"><span class="nb">{user.days === 1 ? 'eine Lesung' : `${user.days} Lesungen`}</span><small>{state}</small></span>
  </button>
</li>

<style>
  li {
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  button {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    min-height: 66px;
    padding: 10px 18px;
  }
  .words {
    flex: 1 1 0;
    line-height: 1.32;
  }
  .words > * {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  b :global(svg) {
    width: 16px;
    height: 16px;
    margin-inline-start: 7px;
    vertical-align: -2px;
    color: var(--soft);
  }
  .state {
    flex: 0 1 auto;
    max-width: 46%;
    text-align: end;
    line-height: 1.32;
    font-size: 15px;
  }
  small {
    display: block;
    color: var(--soft);
    font-size: 15px;
  }
  @media (hover: hover) {
    button:hover {
      background: var(--hush);
    }
  }
</style>
