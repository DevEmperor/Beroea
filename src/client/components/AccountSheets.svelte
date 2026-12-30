<script lang="ts">
  import { api, errorText } from '../lib/api.ts';
  import { renewPush } from '../lib/push.svelte.ts';
  import { closeSheet, navigate, openSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import Hold from './Hold.svelte';
  import Sheet from './Sheet.svelte';

  let { kind }: { kind: 'confirm' | 'email' | 'password' | 'delete' } = $props();
  let email = $state('');
  let current = $state('');
  let password = $state('');
  let wrong = $state('');
  let busy = $state(false);

  async function send(path: string, body: unknown, done: () => void, method = 'POST') {
    if (busy) return;
    busy = true;
    wrong = '';
    try {
      await api(`auth/${path}`, { method, body });
      done();
    } catch (e) {
      wrong = errorText(e);
    } finally {
      busy = false;
    }
  }
</script>

{#if kind === 'confirm'}
  {const address = $derived(store.me?.pendingEmail ?? store.me?.email)}
  <Sheet title="E-Mail-Adresse bestätigen">
    <p>Wir haben einen Link an <b class="mail">{address}</b> geschickt. Er kommt meistens nach wenigen Sekunden an, landet aber manchmal im Spam-Ordner. Wenn er dort liegt, markiere die Nachricht als „Kein Spam“.</p>
    <p class="wrong" role="alert">{wrong}</p>
    <div class="acts">
      <button class="btn main" disabled={busy} onclick={() => send('resend', undefined, () => (closeSheet(), toast('Ein neuer Link ist unterwegs, der bisherige gilt nicht mehr')))}>Noch einmal schicken</button>
      <button class="btn" onclick={() => openSheet({ kind: 'email' })}>Andere Adresse</button>
    </div>
  </Sheet>
{:else if kind === 'email'}
  <Sheet title="E-Mail-Adresse ändern">
    <form
      onsubmit={(e) => {
        e.preventDefault();
        void send('email', { email, password: current }, () => {
          closeSheet();
          toast(`Wir haben einen Link an ${email} geschickt, sieh auch im Spam-Ordner nach`);
          void store.refresh();
        });
      }}
    >
      <label class="field"><span>Neue Adresse</span><input type="email" bind:value={email} required autocomplete="email" /></label>
      <label class="field"><span>Dein Passwort</span><input type="password" bind:value={current} required autocomplete="current-password" /></label>
      <p class="wrong" role="alert">{wrong}</p>
      <button class="btn main wide" disabled={busy}>Adresse ändern</button>
    </form>
  </Sheet>
{:else if kind === 'password'}
  <Sheet title="Passwort ändern">
    <form
      onsubmit={(e) => {
        e.preventDefault();
        void send('password', { current, password }, () => {
          closeSheet();
          void renewPush();
          toast('Das neue Passwort gilt. Andere Geräte sind abgemeldet.');
        });
      }}
    >
      <input type="text" class="vh" autocomplete="username" value={store.me?.email} tabindex="-1" aria-hidden="true" readonly />
      <label class="field"><span>Bisheriges Passwort</span><input type="password" bind:value={current} required autocomplete="current-password" /></label>
      <label class="field"><span>Neues Passwort</span><input type="password" bind:value={password} required minlength="8" autocomplete="new-password" /></label>
      <p class="wrong" role="alert">{wrong}</p>
      <button class="btn main wide" disabled={busy}>Passwort ändern</button>
    </form>
  </Sheet>
{:else}
  <Sheet title="Konto löschen">
    <p>Dein Konto, dein Fortschritt und deine Quizergebnisse werden gelöscht, auch für deine Gruppe. Das lässt sich nicht rückgängig machen.</p>
    <form onsubmit={(e) => e.preventDefault()}>
      <label class="field"><span>Dein Passwort</span><input type="password" bind:value={current} required autocomplete="current-password" /></label>
      <p class="wrong" role="alert">{wrong}</p>
      <Hold
        disabled={busy || !current}
        done={() =>
          send(
            'account',
            { password: current },
            () => {
              store.forget();
              navigate('/', { replace: true });
              toast('Dein Konto ist gelöscht');
            },
            'DELETE',
          )}>Zum Löschen gedrückt halten</Hold
      >
    </form>
  </Sheet>
{/if}

<style>
  .mail {
    overflow-wrap: anywhere;
  }
  .acts {
    margin-top: 20px;
  }
  form {
    margin-top: 14px;
  }
</style>
