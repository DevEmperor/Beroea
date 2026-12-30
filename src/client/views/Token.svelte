<script lang="ts">
  import { onMount } from 'svelte';
  import Mark from '../components/Mark.svelte';
  import { api, errorText } from '../lib/api.ts';
  import { navigate, route } from '../lib/router.svelte.ts';
  import { renewPush } from '../lib/push.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';

  /** Links from e-mails: confirm the address, or choose a new password. */
  let { mode }: { mode: 'verify' | 'reset' } = $props();
  const token = route.hash;
  let phase = $state<'busy' | 'done' | 'failed' | 'form'>('busy');
  let wrong = $state('');
  let password = $state('');
  let changed = $state(false);
  let busy = $state(false);

  onMount(async () => {
    // The key does not stay in the address bar.
    history.replaceState(history.state, '', location.pathname);
    if (mode === 'reset') return void (phase = 'form');
    try {
      const r = await api<{ changed: boolean }>('auth/verify', { body: { token } });
      changed = r.changed;
      phase = 'done';
      if (store.me) void store.refresh();
    } catch (e) {
      wrong = errorText(e);
      phase = 'failed';
    }
  });
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    wrong = '';
    try {
      const r = await api<{ leftGroups?: boolean }>('auth/reset', { body: { token, password } });
      await store.refresh();
      void renewPush();
      navigate('/', { replace: true });
      if (r.leftGroups) toast('Deine E-Mail-Adresse war noch nicht bestätigt. Zur Sicherheit bist du nicht mehr in deiner Gruppe. Lass dir den Einladungslink noch einmal schicken.', { ms: 0, action: { label: 'Verstanden', run: () => {} } });
    } catch (x) {
      wrong = errorText(x);
    } finally {
      busy = false;
    }
  }
</script>

<div class="token">
  <a class="name" href="/"><Mark size={32} />Beröa</a>
  {#if phase === 'busy'}<p class="soft">Einen Moment</p>
  {:else if phase === 'done'}
    <h1 tabindex="-1">{changed ? 'Die neue Adresse gilt' : 'Deine Adresse ist bestätigt'}</h1>
    <div class="acts"><a class="btn main" href="/">Weiter zu Beröa</a></div>
  {:else if phase === 'failed'}
    <h1 tabindex="-1">Das hat nicht geklappt</h1>
    <p>{wrong}. In den Einstellungen kannst du dir einen neuen schicken lassen.</p>
    <div class="acts"><a class="btn main" href="/">Weiter zu Beröa</a></div>
  {:else}
    <h1 tabindex="-1">Neues Passwort</h1>
    <form onsubmit={save}>
      <label class="field"><span>Neues Passwort</span><input type="password" bind:value={password} required minlength="8" autocomplete="new-password" /><small class="hint">Mindestens 8 Zeichen</small></label>
      <p class="wrong" role="alert">{wrong}</p>
      <button class="btn main wide" disabled={busy}>Speichern und anmelden</button>
    </form>
    {#if wrong}<a class="link" href="/forgot-password">Einen neuen Link anfordern</a>{/if}
  {/if}
</div>

<style>
  .token {
    max-width: 440px;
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
    margin-bottom: clamp(20px, 7vh, 70px);
  }
  h1 {
    margin-bottom: 14px;
  }
  .acts {
    margin-top: 22px;
  }
  .field .hint {
    margin-top: 5px;
  }
</style>
