<script lang="ts">
  import { api, errorText } from '../lib/api.ts';
  import { CodeRequest, type Proof } from '../lib/code.svelte.ts';
  import { renewPush } from '../lib/push.svelte.ts';
  import { closeSheet, navigate, openSheet } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';
  import CodeEntry from './CodeEntry.svelte';
  import Hold from './Hold.svelte';
  import Sheet from './Sheet.svelte';

  let { kind }: { kind: 'confirm' | 'email' | 'password' | 'delete' } = $props();
  let email = $state('');
  let current = $state('');
  let password = $state('');
  let wrong = $state('');
  let busy = $state(false);
  /** Whoever has no password shows with a code from an e-mail that it is them. */
  let byCode = $derived(store.me?.password === false);
  let request = $state.raw<CodeRequest | null>(null);
  let code = $state('');

  async function during(run: () => Promise<void>) {
    if (busy) return;
    busy = true;
    wrong = '';
    try {
      await run();
    } catch (e) {
      wrong = errorText(e);
    } finally {
      busy = false;
    }
  }
  /** Sends it with the password or with the code. */
  const prove = (send: (proof: Proof | object) => Promise<unknown>) => (request ? request.use(code, send) : send({}));

  const again = () =>
    during(async () => {
      await api('auth/resend', { method: 'POST' });
      closeSheet();
      toast('Ein neuer Link ist unterwegs, der bisherige gilt nicht mehr');
    });
  const changeEmail = () =>
    during(async () => {
      await prove((proof) => api('auth/email', { body: { email, password: current, ...proof } }));
      closeSheet();
      toast(`Wir haben einen Link an ${email} geschickt, sieh auch im Spam-Ordner nach`);
      void store.refresh();
    });
  const changePassword = () =>
    during(async () => {
      const had = !byCode;
      await prove((proof) => api('auth/password', { body: { current, password, ...proof } }));
      closeSheet();
      void renewPush();
      toast(had ? 'Das neue Passwort gilt. Andere Geräte sind abgemeldet.' : 'Das Passwort gilt. Andere Geräte sind abgemeldet.');
      void store.refresh();
    });
  const remove = () =>
    during(async () => {
      await prove((proof) => api('auth/account', { method: 'DELETE', body: { password: current, ...proof } }));
      store.forget();
      navigate('/', { replace: true });
      toast('Dein Konto ist gelöscht');
    });

  const askCode = () =>
    during(async () => {
      const next = new CodeRequest(store.me!.email);
      await next.send();
      request = next;
    });
  /** The form is complete: a code is asked for, or it goes out at once. */
  const submit = (run: () => Promise<void>) => (e: SubmitEvent) => {
    e.preventDefault();
    void (byCode && !request ? askCode() : run());
  };
</script>

{#snippet codeStep(label: string, run: () => Promise<void>)}
  <CodeEntry request={request!} go={run} bind:code bind:wrong {busy}>
    <button class="btn main wide" disabled={busy || code.length < 6}>{label}</button>
  </CodeEntry>
{/snippet}

{#if kind === 'confirm'}
  {const address = $derived(store.me?.pendingEmail ?? store.me?.email)}
  <Sheet title="E-Mail-Adresse bestätigen">
    <p>Wir haben einen Link an <b class="mail">{address}</b> geschickt. Er kommt meistens nach wenigen Sekunden an, landet aber manchmal im Spam-Ordner. Wenn er dort liegt, markiere die Nachricht als „Kein Spam“.</p>
    <p class="wrong" role="alert">{wrong}</p>
    <div class="acts">
      <button class="btn main" disabled={busy} onclick={again}>Noch einmal schicken</button>
      <button class="btn" onclick={() => openSheet({ kind: 'email' })}>Andere Adresse</button>
    </div>
  </Sheet>
{:else if kind === 'email'}
  <Sheet title="E-Mail-Adresse ändern">
    <form onsubmit={submit(changeEmail)}>
      {#if request}{@render codeStep('Adresse ändern', changeEmail)}
      {:else}
        <label class="field"><span>Neue Adresse</span><input type="email" bind:value={email} required autocomplete="email" /></label>
        {#if byCode}<p class="hint">Damit wir wissen, dass du es bist, schicken wir einen Code an {store.me?.email}</p>
        {:else}<label class="field"><span>Dein Passwort</span><input type="password" bind:value={current} required autocomplete="current-password" /></label>{/if}
        <p class="wrong" role="alert">{wrong}</p>
        <button class="btn main wide" disabled={busy}>{byCode ? 'Code schicken' : 'Adresse ändern'}</button>
      {/if}
    </form>
  </Sheet>
{:else if kind === 'password'}
  <Sheet title={byCode ? 'Passwort festlegen' : 'Passwort ändern'}>
    <form onsubmit={submit(changePassword)}>
      {#if request}{@render codeStep('Passwort festlegen', changePassword)}
      {:else}
        <input type="text" class="vh" autocomplete="username" value={store.me?.email} tabindex="-1" aria-hidden="true" readonly />
        {#if !byCode}<label class="field"><span>Bisheriges Passwort</span><input type="password" bind:value={current} required autocomplete="current-password" /></label>{/if}
        <label class="field"><span>Neues Passwort</span><input type="password" bind:value={password} required minlength="8" autocomplete="new-password" /></label>
        {#if byCode}<p class="hint">Damit wir wissen, dass du es bist, schicken wir einen Code an {store.me?.email}</p>{/if}
        <p class="wrong" role="alert">{wrong}</p>
        <button class="btn main wide" disabled={busy}>{byCode ? 'Code schicken' : 'Passwort ändern'}</button>
      {/if}
    </form>
  </Sheet>
{:else}
  <Sheet title="Konto löschen">
    <p>Dein Konto, dein Fortschritt und deine Quizergebnisse werden gelöscht, auch für deine Gruppe. Das lässt sich nicht rückgängig machen.</p>
    <form onsubmit={(e) => (e.preventDefault(), byCode && !request && askCode())}>
      {#if request}
        <CodeEntry {request} bind:code bind:wrong {busy}>
          <Hold disabled={busy || code.length < 6} done={remove}>Zum Löschen gedrückt halten</Hold>
        </CodeEntry>
      {:else if byCode}
        <p class="hint">Damit wir wissen, dass du es bist, schicken wir einen Code an {store.me?.email}</p>
        <p class="wrong" role="alert">{wrong}</p>
        <button class="btn main wide" disabled={busy}>Code schicken</button>
      {:else}
        <label class="field"><span>Dein Passwort</span><input type="password" bind:value={current} required autocomplete="current-password" /></label>
        <p class="wrong" role="alert">{wrong}</p>
        <Hold disabled={busy || !current} done={remove}>Zum Löschen gedrückt halten</Hold>
      {/if}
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
  form > .hint {
    margin-bottom: 16px;
    overflow-wrap: anywhere;
  }
</style>
