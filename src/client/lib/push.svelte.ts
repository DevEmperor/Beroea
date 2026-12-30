import { api, errorText } from './api.ts';
import { iconIsStale } from './device.svelte.ts';
import { session } from './keep.ts';
import { openSheet } from './router.svelte.ts';
import { store } from './store.svelte.ts';
import { toast } from './toasts.svelte.ts';

/** Notifications on this device. Which ones someone gets belongs to the account, this is about the device. */
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isPhone = () => matchMedia('(pointer: coarse)').matches;

const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const push = $state<{ status: 'unknown' | 'unsupported' | 'home-screen' | 'blocked' | 'off' | 'on'; busy: boolean }>({
  status: supported ? 'unknown' : isIos() && !isStandalone() ? 'home-screen' : 'unsupported',
  busy: false,
});

const registration = async () => (await navigator.serviceWorker.getRegistration()) ?? null;
const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function checkPush() {
  if (!supported) return;
  if (Notification.permission === 'denied') return void (push.status = 'blocked');
  const reg = await registration();
  if (!reg) return void (push.status = 'off');
  const sub = await reg.pushManager.getSubscription();
  push.status = sub && Notification.permission === 'granted' ? 'on' : 'off';
  // The server may have dropped it, or another account used this browser.
  const id = store.me?.id;
  if (sub && id && push.status === 'on' && session.get('beroea.push') !== id) {
    await api('push', { body: sub.toJSON() }).then(() => session.set('beroea.push', id), () => {});
  }
}

/** With a new password the server forgets all devices. This one stays signed in, so it registers again. */
export async function renewPush() {
  session.set('beroea.push', null);
  await checkPush();
}

/** Has to run in the click itself: Safari asks only then. */
export async function enablePush(): Promise<boolean> {
  if (!supported || !store.vapid) return false;
  push.busy = true;
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      push.status = permission === 'denied' ? 'blocked' : 'off';
      return false;
    }
    const reg = (await registration()) ?? (await navigator.serviceWorker.register('/sw.js'));
    await navigator.serviceWorker.ready;
    const key = keyBytes(store.vapid);
    let sub = await reg.pushManager.getSubscription();
    // A subscription made with another key cannot be used any more.
    const old = sub?.options.applicationServerKey;
    if (sub && old && String(new Uint8Array(old)) !== String(key)) {
      await sub.unsubscribe();
      sub = null;
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await api('push', { body: sub.toJSON() });
    push.status = 'on';
    return true;
  } finally {
    push.busy = false;
  }
}

export async function disablePush() {
  const sub = await (await registration())?.pushManager.getSubscription();
  if (sub) {
    await api('push', { method: 'DELETE', body: { endpoint: sub.endpoint } }).catch(() => {});
    await sub.unsubscribe();
  }
  push.status = 'off';
}

/** On or off, asked for in a click. A first notification shows that it works. */
export async function turnPush(on: boolean) {
  try {
    if (!on) return await disablePush();
    if (!(await enablePush())) return;
    store.note('push');
    void store.setMe({ notify: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }).catch((e) => toast(errorText(e)));
    await testPush();
  } catch (e) {
    toast(errorText(e));
  }
}

export async function endpoint(): Promise<string | undefined> {
  if (!supported) return undefined;
  return (await (await registration())?.pushManager.getSubscription())?.endpoint;
}

export async function testPush() {
  await api('push/test', { body: { endpoint: await endpoint() } });
}

/** The browser's own offer to install the app (Chrome, Edge). */
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
export const install = $state<{ event: InstallEvent | null; done: boolean }>({ event: null, done: isStandalone() });
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  install.event = e as InstallEvent;
});
addEventListener('appinstalled', () => {
  install.done = true;
  install.event = null;
});
/** Shows the browser's own question. Afterwards the offer is used up. */
export async function askInstall(): Promise<boolean> {
  const event = install.event;
  if (!event) return false;
  // Asked with the icon in the colour the page was opened with. With another one the page has to start again.
  if (iconIsStale()) return (location.href = '/?install'), false;
  await event.prompt();
  const { outcome } = await event.userChoice;
  install.event = null;
  return outcome === 'accepted';
}
/** How to do it by hand. Browsers read the icon when the page is opened, so after a new colour it starts again. */
export function openInstall() {
  if (iconIsStale()) location.href = '/?install';
  else openSheet({ kind: 'install' });
}
