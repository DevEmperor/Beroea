<script lang="ts">
  import Mail from '@lucide/svelte/icons/mail';
  import { untrack } from 'svelte';
  import CodeEntry from '../components/CodeEntry.svelte';
  import Mark from '../components/Mark.svelte';
  import Segmented from '../components/Segmented.svelte';
  import { api, errorText } from '../lib/api.ts';
  import { CodeRequest } from '../lib/code.svelte.ts';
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
  /** How someone new wants to sign in from now on. */
  let way = $state<'code' | 'password'>('code');
  /** The code that is on its way. */
  let request = $state.raw<CodeRequest | null>(null);
  let code = $state('');
  /** The address is proven, but has no account yet: name and consent are missing. */
  let ticket = $state('');
  let mail = $state<HTMLInputElement>();
  const invite = session.get('beroea.invite') ?? undefined;
  const group = session.get('beroea.invite.name');
  let title = $derived(request && mode !== 'forgot' && !ticket ? 'Dein Code' : mode === 'login' && !ticket ? 'Anmelden' : mode === 'forgot' ? 'Passwort vergessen' : 'Konto anlegen');

  // Another form: a message from the one before does not belong to it, but a code may be waiting for it.
  $effect(() => {
    const m = mode;
    untrack(() => {
      wrong = '';
      code = '';
      ticket = '';
      sent = false;
      const waiting = m === 'forgot' ? null : CodeRequest.waiting(m);
      request = waiting?.request ?? null;
      if (waiting) {
        email = waiting.request.email;
        name = waiting.name;
        // It was given before the code was sent.
        if (m === 'register') consent = true;
      }
    });
  });

  async function during(run: () => Promise<void>) {
    if (busy) return;
    busy = true;
    wrong = '';
    try {
      await run();
    } catch (x) {
      wrong = errorText(x);
    } finally {
      busy = false;
    }
  }
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

  async function enter() {
    session.set('beroea.invite', null);
    session.set('beroea.invite.name', null);
    await store.refresh();
    navigate('/', { replace: true });
  }

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    void during(async () => {
      if (ticket) {
        await api('auth/register', { body: { ticket, name, consent, invite, tz: zone() } });
        return enter();
      }
      if (mode === 'forgot') {
        await api('auth/request-reset', { body: { email } });
        sent = true;
        return;
      }
      if (mode === 'register' && way === 'code') return ask();
      if (mode === 'register') await api('auth/register', { body: { email, name, password, consent, invite, tz: zone() } });
      else await api('auth/login', { body: { email, password, invite } });
      await enter();
      if (mode === 'register') toast(`Wir haben einen Link zum Bestätigen an ${email.trim()} geschickt. Sieh auch im Spam-Ordner nach.`, { ms: 9000 });
    });
  };

  async function ask() {
    const next = new CodeRequest(email.trim(), { email: email.trim(), mode: mode as 'login' | 'register', name });
    await next.send();
    code = '';
    request = next;
  }
  /** Signing in without the password: only the address has to be there. */
  function askInstead() {
    if (!mail?.reportValidity()) return;
    void during(ask);
  }

  const useCode = () =>
    void during(async () => {
      if (!request) return;
      const r = await request.use(code, (proof) => api<{ ticket?: string; unconfirmed?: boolean; leftGroups?: boolean }>('auth/code/check', { body: { ...proof, invite } }));
      if (r.ticket) {
        if (mode === 'register') {
          await api('auth/register', { body: { ticket: r.ticket, name, consent, invite, tz: zone() } });
          return enter();
        }
        ticket = r.ticket;
        consent = false;
        return;
      }
      await enter();
      if (r.unconfirmed)
        toast(`Deine E-Mail-Adresse war noch nicht bestätigt. Zur Sicherheit gilt das bisherige Passwort nicht mehr${r.leftGroups ? ', und du bist nicht mehr in deiner Gruppe. Lass dir den Einladungslink noch einmal schicken.' : '.'}`, { ms: 0, action: { label: 'Verstanden', run: () => {} } });
      else if (mode === 'register') toast('Zu dieser Adresse gab es schon ein Konto, du bist jetzt angemeldet');
    });

  function back() {
    request?.done();
    request = null;
    code = '';
    wrong = '';
  }
</script>

<div class="auth">
  <a class="name" href="/"><Mark size={32} />Beröa</a>
  <h1 tabindex="-1">{title}</h1>
  {#if group && mode !== 'forgot'}<p class="soft">Danach bist du in der Gruppe {group}</p>{/if}

  {#if sent}
    <p>Wenn es zu {email} ein Konto gibt, ist jetzt ein Link unterwegs. Er gilt eine Stunde. Sieh auch im Spam-Ordner nach, falls er nicht ankommt.</p>
    <a class="link" href="/login">Zurück zur Anmeldung</a>
  {:else if request && !ticket}
    <form
      class="code"
      onsubmit={(e) => {
        e.preventDefault();
        useCode();
      }}
    >
      <CodeEntry {request} go={useCode} bind:code bind:wrong {busy} {back}>
        <button class="btn main wide" disabled={busy || code.length < 6}>{mode === 'register' ? 'Konto anlegen' : 'Anmelden'}</button>
      </CodeEntry>
    </form>
  {:else}
    <form onsubmit={submit}>
      {#if ticket}<p class="new">Zu {email} gibt es noch kein Konto. Wenn du eines möchtest, fehlt nur noch dein Name.</p>{/if}
      {#if mode === 'register' || ticket}
        <label class="field"><span>Name</span><input type="text" bind:value={name} required maxlength="40" autocomplete="given-name" /><small class="hint">So sieht dich deine Gruppe</small></label>
      {/if}
      {#if !ticket}
        <label class="field"><span>E-Mail-Adresse</span><input bind:this={mail} type="email" name="email" bind:value={email} required autocomplete={mode === 'register' ? 'email' : 'username'} autocapitalize="none" spellcheck="false" /></label>
        {#if mode === 'register'}
          <div class="way">
            <p>Anmelden mit</p>
            <Segmented label="Anmelden mit" options={[['code', 'Code per E-Mail'], ['password', 'Passwort']]} value={way} change={(v) => (way = v)} />
            {#if way === 'code'}<p class="hint">Ein Passwort brauchst du dann nicht</p>{/if}
          </div>
        {/if}
        {#if mode === 'login' || (mode === 'register' && way === 'password')}
          <div class="field">
            <label for="pw"><b>Passwort</b></label>
            <div class="pw">
              <input id="pw" name="password" type={shown ? 'text' : 'password'} bind:value={password} required minlength={mode === 'register' ? 8 : 1} autocomplete={mode === 'register' ? 'new-password' : 'current-password'} />
              <button type="button" onclick={() => (shown = !shown)} aria-pressed={shown}>{shown ? 'Verbergen' : 'Anzeigen'}</button>
            </div>
            {#if mode === 'register'}<small class="hint">Mindestens 8 Zeichen</small>{/if}
          </div>
        {/if}
      {/if}
      {#if mode === 'register' || ticket}
        <label class="agree"><input type="checkbox" bind:checked={consent} required /><span>Ich bin einverstanden, dass Beröa speichert, was ich in der Bibel gelesen habe, und es meinen Gruppen zeigt. Mehr dazu steht im <a href="/privacy" target="_blank">Datenschutz</a>.</span></label>
      {/if}
      <p class="wrong" role="alert">{wrong}</p>
      <button class="btn main wide" disabled={busy}>{mode === 'forgot' ? 'Link schicken' : mode === 'login' && !ticket ? 'Anmelden' : mode === 'register' && way === 'code' ? 'Code schicken' : 'Konto anlegen'}</button>
      {#if mode === 'login' && !ticket}
        <p class="or">oder ohne Passwort</p>
        <button type="button" class="btn wide" disabled={busy} onclick={askInstead}><Mail />Code per E-Mail schicken</button>
      {/if}
    </form>
    <div class="other">
      {#if ticket}<button class="link" onclick={() => ((ticket = ''), back())}>Andere Adresse</button>
      {:else if mode === 'login'}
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
  form.code {
    margin-top: 14px;
  }
  .new {
    margin-bottom: 18px;
    overflow-wrap: anywhere;
  }
  .field .hint {
    margin-top: 5px;
  }
  .field label {
    display: block;
    margin-bottom: 6px;
  }
  .way {
    margin-bottom: 17px;
  }
  .way p:first-child {
    font-weight: 600;
    margin-bottom: 6px;
  }
  .way .hint {
    margin-top: 6px;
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
  .or {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 16px 0;
    color: var(--soft);
    font-size: 15px;
  }
  .or::before,
  .or::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--line);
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
