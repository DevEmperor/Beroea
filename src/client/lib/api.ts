export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  const file = opts.body instanceof Blob ? opts.body : null;
  try {
    res = await fetch('/api/' + path, {
      method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
      headers: { 'Content-Type': file?.type ?? 'application/json', 'X-Beroea': '1' },
      body: file ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
      credentials: 'same-origin',
      // A connection that hangs would otherwise hold up everything behind it for minutes.
      signal: AbortSignal.timeout?.(file ? 90_000 : 30_000),
    });
  } catch {
    throw new ApiError(0, 'offline', 'No connection');
  }
  let data: { error?: string; message?: string } | null = null;
  try {
    data = await res.json();
  } catch {
    // Not JSON, for example an error page in front of the server.
  }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'error', data?.message ?? res.statusText);
  // Every answer of the server is an object. Anything else comes from somewhere on the way to it.
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError(0, 'error', 'Not an answer from Beröa');
  return data as T;
}

const MESSAGES: Record<string, string> = {
  offline: 'Keine Verbindung. Versuche es noch einmal, wenn du wieder online bist.',
  'rate-limited': 'Zu viele Versuche. Bitte warte eine Minute.',
  'too-many-today': 'Das waren sehr viele auf einmal. Versuche es morgen noch einmal.',
  'mail-pause': 'Der letzte Link ist gerade erst unterwegs. Schau auch im Spam-Ordner nach oder versuche es in ein paar Minuten noch einmal.',
  'invalid-email': 'Diese E-Mail-Adresse sieht nicht richtig aus',
  'email-taken': 'Zu dieser E-Mail-Adresse gibt es schon ein Konto',
  'same-email': 'Das ist schon deine Adresse',
  'weak-password': 'Das Passwort braucht mindestens 8 Zeichen',
  'invalid-credentials': 'E-Mail-Adresse oder Passwort stimmt nicht. Mit einem Code geht es auch ohne Passwort.',
  'wrong-code': 'Dieser Code stimmt nicht',
  'code-expired': 'Dieser Code gilt nicht mehr. Lass dir einen neuen schicken.',
  'code-used-up': 'Der Code war zu oft falsch. Lass dir einen neuen schicken.',
  'too-many-codes': 'Heute sind schon sehr viele Codes an diese Adresse gegangen. Versuche es morgen noch einmal.',
  'mail-failed': 'Die E-Mail ließ sich nicht verschicken. Versuche es in ein paar Minuten noch einmal.',
  'wrong-password': 'Das Passwort stimmt nicht',
  'invalid-token': 'Der Link ist abgelaufen oder wurde schon benutzt',
  'invalid-invite': 'Diese Einladung gibt es nicht mehr. Lass dir einen neuen Link schicken.',
  'group-full': 'Diese Gruppe ist voll',
  'too-many-groups': 'Du bist schon in acht Gruppen, mehr gehen nicht',
  'no-consent': 'Ohne deine Zustimmung kann Beröa nicht speichern, was du gelesen hast',
  'bad-picture': 'Dieses Bild lässt sich nicht verwenden',
  invalid: 'Das lässt sich so nicht speichern. Prüfe, was du geschrieben hast.',
  'not-found': 'Das gibt es nicht mehr',
  'own-account': 'Das geht mit deinem eigenen Konto nur in den Einstellungen',
  unauthorized: 'Du bist nicht mehr angemeldet',
  'push-failed': 'Die Probe-Mitteilung kam nicht an. Schalte die Mitteilungen einmal aus und wieder ein.',
};

/** An error in words for the person in front of the screen. */
export const errorText = (e: unknown): string => (e instanceof ApiError && MESSAGES[e.code]) || 'Das hat nicht geklappt. Versuche es gleich noch einmal.';
