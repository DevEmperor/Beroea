// What the browser keeps for Beröa. Its storage may be full or switched off (private windows, strict settings),
// and what is in it may be damaged. Nothing here ever throws: what cannot be written lasts until the page is
// closed.

function area(name: 'localStorage' | 'sessionStorage') {
  const memory = new Map<string, string | null>();
  return {
    get(key: string): string | null {
      const own = memory.get(key);
      if (own !== undefined) return own;
      try {
        return globalThis[name].getItem(key);
      } catch {
        return null;
      }
    },
    /** `null` takes it away. */
    set(key: string, value: string | null) {
      try {
        if (value === null) globalThis[name].removeItem(key);
        else globalThis[name].setItem(key, value);
        memory.delete(key);
      } catch {
        memory.set(key, value);
      }
    },
  };
}
/** Stays on the device. */
export const local = area('localStorage');
/** Lasts as long as the tab. */
export const session = area('sessionStorage');

/** Something kept as JSON, null when there is nothing or it cannot be read. What it is has to be checked. */
export function kept(key: string): unknown {
  try {
    return JSON.parse(local.get(key) ?? 'null');
  } catch {
    return null;
  }
}
export const keep = (key: string, value: unknown) => local.set(key, value === null ? null : JSON.stringify(value));

export const STATE = 'beroea.state';
export const OUTBOX = 'beroea.outbox';
export const DEVICE = 'beroea.device';
export const WATCHWORDS = 'beroea.watchwords';
export const CODE = 'beroea.code';
export const LIBRARY = 'beroea.library';
