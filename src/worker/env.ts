import type { Channel } from './channel.ts';

declare global {
  /** Version from package.json, set at build time (vite.config.ts). */
  const __APP_VERSION__: string;
}

export interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface EmailBinding {
  send(message: {
    to: string;
    from: string | { email: string; name: string };
    replyTo?: string | { email: string; name: string };
    subject: string;
    text: string;
    html?: string;
    headers?: Record<string, string>;
  }): Promise<{ messageId?: string } | undefined>;
}

export interface Env {
  DB: D1Database;
  CHANNELS: DurableObjectNamespace<Channel>;
  ASSETS: Fetcher;
  AUTH_LIMIT?: RateLimit;
  API_LIMIT?: RateLimit;
  /** Per person rather than per network. */
  USER_LIMIT?: RateLimit;
  EMAIL?: EmailBinding;
  DO_JURISDICTION?: string;
  EMAIL_FROM?: string;
  /** Address for questions, mentioned in account e-mails. */
  SUPPORT_EMAIL?: string;
  APP_URL?: string;
  /** Secret. Addresses of the accounts that run the app, separated by commas. Only confirmed ones count. */
  ADMIN_EMAILS?: string;
  VAPID_PUBLIC_KEY?: string;
  /** Secret. Private half of the Web Push key pair (base64url, 32 bytes). */
  VAPID_PRIVATE_KEY?: string;
}
