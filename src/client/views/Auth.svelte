<script lang="ts">
  import Mark from '../components/Mark.svelte';
  import { api, errorText } from '../lib/api.ts';
  import { session } from '../lib/keep.ts';
  import { navigate } from '../lib/router.svelte.ts';
  import { store } from '../lib/store.svelte.ts';
  import { toast } from '../lib/toasts.svelte.ts';

  let { mode }: { mode: 'login' | 'register' | 'forgot' } = $props();
  let email = $state('');
  let name = $state('');
  let password = $state('');
  let consent = $state(false);
  let wrong = $state('');
  let busy = $state(false);
  let sent = $state(false);
  let shown = $state(false);
  const invite = session.get('beroea.invite') ?? undefined;
  const group = session.get('beroea.invite.name');
  // A message from the form before does not belong to this one.
  $effect(() => {
    void mode;
    wrong = '';
  });

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    wrong = '';
    try {
      if (mode === 'forgot') {
        await api('auth/request-reset', { body: { email } });
        sent = true;
        return;
      }
      if (mode === 'register') await api('auth/register', { body: { email, name, password, consent, invite, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      else await api('auth/login', { body: { email, password, invite } });
      session.set('beroea.invite', null);
      session.set('beroea.invite.name', null);
      await store.refresh();
      navigate('/', { replace: true });
      if (mode === 'register') toast(`Wir haben einen Link zum Bestätigen an ${email.trim()} geschickt. Sieh auch im Spam-Ordner nach.`, { ms: 9000 });
    } catch (x) {
      wrong = errorText(x);
    } finally {
      busy = false;
    }
  }
</script>

<div class="auth">
  <a class="name" href="/"><Mark size={32} />Beröa</a>
  <h1 tabindex="-1">{mode === 'login' ? 'Anmelden' : mode === 'register' ? 'Konto anlegen' : 'Passwort vergessen'}</h1>
  {#if group && mode !== 'forgot'}<p class="soft">Danach bist du in der Gruppe {group}</p>{/if}

  {#if sent}
    <p>Wenn es zu {email} ein Konto gibt, ist jetzt ein Link unterwegs. Er gilt eine Stunde. Sieh auch im Spam-Ordner nach, falls er nicht ankommt.</p>
    <a class="link" href="/login">Zurück zur Anmeldung</a>
  {:else}
    <form onsubmit={submit}>
      {#if mode === 'register'}
        <label class="field"><span>Name</span><input type="text" bind:value={name} required maxlength="40" autocomplete="given-name" /><small class="hint">So sieht dich deine Gruppe</small></label>
      {/if}
      <label class="field"><span>E-Mail-Adresse</span><input type="email" name="email" bind:value={email} required autocomplete={mode === 'register' ? 'email' : 'username'} autocapitalize="none" spellcheck="false" /></label>
      {#if mode !== 'forgot'}
        <div class="field">
          <label for="pw"><b>Passwort</b></label>
          <div class="pw">
            <input id="pw" name="password" type={shown ? 'text' : 'password'} bind:value={password} required minlength={mode === 'register' ? 8 : 1} autocomplete={mode === 'register' ? 'new-password' : 'current-password'} />
            <button type="button" onclick={() => (shown = !shown)} aria-pressed={shown}>{shown ? 'Verbergen' : 'Anzeigen'}</button>
          </div>
          {#if mode === 'register'}<small class="hint">Mindestens 8 Zeichen</small>{/if}
        </div>
      {/if}
      {#if mode === 'register'}
        <label class="agree"><input type="checkbox" bind:checked={consent} required /><span>Ich bin einverstanden, dass Beröa speichert, was ich in der Bibel gelesen habe, und es meinen Gruppen zeigt. Mehr dazu steht im <a href="/privacy" target="_blank">Datenschutz</a>.</span></label>
      {/if}
      <p class="wrong" role="alert">{wrong}</p>
      <button class="btn main wide" disabled={busy}>{mode === 'login' ? 'Anmelden' : mode === 'register' ? 'Konto anlegen' : 'Link schicken'}</button>
    </form>
    <div class="other">
      {#if mode === 'login'}
        <a class="link" href="/forgot-password">Passwort vergessen</a>
        <a class="link" href="/register">Noch kein Konto?</a>
      {:else}<a class="link" href="/login">{mode === 'register' ? 'Du hast schon ein Konto?' : 'Zurück zur Anmeldung'}</a>{/if}
    </div>
  {/if}
</div>

<style>
  .auth {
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
    margin-bottom: 10px;
  }
  form {
    margin-top: 22px;
  }
  .field .hint {
    margin-top: 5px;
  }
  .field label {
    display: block;
    margin-bottom: 6px;
  }
  .pw {
    position: relative;
  }
  .pw input {
    padding-inline-end: 112px;
  }
  .pw button {
    position: absolute;
    right: 3px;
    top: 3px;
    height: 44px;
    padding: 0 13px;
    font-size: 15px;
    color: var(--soft);
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    text-decoration-color: var(--line);
  }
  .agree {
    display: flex;
    gap: 13px;
    margin: 20px 0 18px;
    line-height: 1.42;
    cursor: pointer;
  }
  .agree input {
    width: 24px;
    height: 24px;
    margin: 0;
    flex: none;
    accent-color: var(--accent);
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 20px;
    margin-top: 12px;
  }
</style>
