export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
  leaving?: boolean;
  /** Stays until it is answered. */
  stays?: boolean;
  at: number;
}
export const toasts = $state<Toast[]>([]);
let next = 1;

/** Shows a message at the bottom. `ms: 0` keeps it until it is answered. */
export function toast(text: string, opts: { ms?: number; action?: Toast['action'] } = {}): number {
  const id = next++;
  // The same message again replaces the earlier one instead of piling up.
  const same = toasts.findIndex((t) => t.text === text && !t.leaving);
  if (same >= 0) toasts.splice(same, 1);
  toasts.push({ id, text, action: opts.action, stays: opts.ms === 0, at: Date.now() });
  if (toasts.length > 4) toasts.shift();
  if (opts.ms !== 0) setTimeout(() => dismiss(id), opts.ms ?? (opts.action ? 6000 : 3800));
  return id;
}

/** On another page the messages of the last one would only be in the way. */
export function clearToasts() {
  for (const t of [...toasts]) if (!t.stays && Date.now() - t.at > 400) dismiss(t.id);
}

export function dismiss(id: number) {
  const t = toasts.find((x) => x.id === id);
  if (!t || t.leaving) return;
  t.leaving = true;
  setTimeout(() => {
    const i = toasts.findIndex((x) => x.id === id);
    if (i >= 0) toasts.splice(i, 1);
  }, 260);
}
