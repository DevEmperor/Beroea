<script lang="ts">
  import { onMount } from 'svelte';
  import Avatar from '../components/Avatar.svelte';
  import Mark from '../components/Mark.svelte';
  import { api, errorText } from '../lib/api.ts';
  import { list } from '../lib/format.ts';
  import { session } from '../lib/keep.ts';
  import { navigate } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';

  let { code }: { code: string } = $props();
  let info = $state<{ name: string; people: { name: string; color: string }[] } | null>(null);
  let wrong = $state('');
  let busy = $state(false);
  let member = $derived(store.groups.find((g) => g.invite === code));
  let names = $derived(info?.people.map((p) => p.name) ?? []);
  let who = $derived(names.length > 4 ? names.slice(0, 4).join(', ') + ' und andere' : list(names));

  onMount(async () => {
    try {
      const r = await api<NonNullable<typeof info>>(`invites/${encodeURIComponent(code)}`);
      if (typeof r.name !== 'string' || !Array.isArray(r.people)) throw new Error('Not an invitation');
      info = r;
      session.set('beroea.invite', code);
      session.set('beroea.invite.name', r.name);
    } catch (e) {
      wrong = errorText(e);
    }
  });
  async function join() {
    if (busy) return;
    busy = true;
    const name = info!.name;
    try {
      const r = await api<{ group: string }>(`invites/${encodeURIComponent(code)}`, { method: 'POST' });
      session.set('beroea.group', r.group);
      session.set('beroea.invite', null);
      session.set('beroea.invite.name', null);
      await store.refresh();
      navigate('/group', { replace: true });
      toast(`Du bist jetzt in ${name}`);
    } catch (e) {
      wrong = errorText(e);
      busy = false;
    }
  }
</script>

<div class="invite">
  <a class="name" href="/"><Mark size={32} />Beröa</a>
  {#if info}
    <div class="faces">{#each info.people as p, i (i)}<Avatar name={p.name} color={p.color} size={46} />{/each}</div>
    <h1 tabindex="-1">Lies mit in {info.name}</h1>
    <p>{who} {info.people.length === 1 ? 'liest' : 'lesen'} die ganze Bibel in zwei Jahren, vom 1. bis zum 15. jedes Monats etwa zehn Minuten am Tag.</p>
    {#if member}<p class="in">Du bist schon dabei</p>{/if}
    <p class="wrong" role="alert">{wrong}</p>
    <div class="acts">
      {#if member}<a class="btn main" href="/group">Zur Gruppe</a>
      {:else if store.phase === 'ready'}<button class="btn main wide" disabled={busy} onclick={join}>Beitreten</button>
      {:else}<a class="btn main" href="/register">Konto anlegen und beitreten</a><a class="btn" href="/login">Ich habe schon ein Konto</a>{/if}
    </div>
  {:else if wrong}
    <h1 tabindex="-1">Einladung</h1>
    <p>{wrong}</p>
    <div class="acts"><a class="btn main" href="/">Weiter zu Beröa</a></div>
  {/if}
</div>

<style>
  .invite {
    max-width: 480px;
    margin: 0 auto;
    padding: 14px 18px 40px;
  }
  .name {
    display: inline-flex;
    align-items: center;
    gap: 11px;
    font-weight: 740;
    font-size: 25px;
    font-stretch: 88%;
    text-decoration: none;
    min-height: 44px;
    margin-bottom: clamp(24px, 8vh, 80px);
  }
  .faces {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 18px;
  }
  h1 {
    font-size: clamp(38px, 10vw, 52px);
    margin-bottom: 12px;
    overflow-wrap: anywhere;
  }
  .in {
    margin-top: 12px;
    font-weight: 620;
  }
  .acts {
    margin-top: 28px;
  }
</style>
