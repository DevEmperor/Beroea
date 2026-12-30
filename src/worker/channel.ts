import { DurableObject } from 'cloudflare:workers';
import type { LiveMessage } from '../shared/types.ts';
import type { Env } from './env.ts';

/**
 * One channel per person. All devices of that person listen here, and whatever happens in their groups
 * (someone ticks a day, someone starts reading) is sent to the channel of everyone concerned. It stores
 * nothing: the state lives in D1, a device that was away fetches it again.
 */
export class Channel extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Keep-alive pings are answered without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const { 0: client, 1: server } = new WebSocketPair();
    // Tagged with the session, so signing out elsewhere can end exactly those connections.
    this.ctx.acceptWebSocket(server, [request.headers.get('X-Session') ?? '-']);
    server.send(JSON.stringify({ t: 'hello', v: __APP_VERSION__ } satisfies LiveMessage));
    return new Response(null, { status: 101, webSocket: client });
  }

  async publish(messages: LiveMessage[]): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        for (const m of messages) ws.send(JSON.stringify(m));
      } catch {
        // Already closing.
      }
    }
  }

  /** Ends the connections of signed-out sessions: all but `keep`, or only `only`. */
  async drop(opts: { keep?: string; only?: string } = {}): Promise<void> {
    for (const ws of opts.only ? this.ctx.getWebSockets(opts.only) : this.ctx.getWebSockets()) {
      if (opts.keep && this.ctx.getTags(ws).includes(opts.keep)) continue;
      try {
        // Said before closing as well: the end of a connection can take seconds to reach the browser.
        ws.send(JSON.stringify({ t: 'bye' } satisfies LiveMessage));
        ws.close(4001, 'signed-out');
      } catch {
        // Already closing.
      }
    }
  }

  override async webSocketMessage(): Promise<void> {
    // Devices only listen here. Changes go through the API.
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code);
    } catch {
      // Already closed.
    }
  }
}

export function channel(env: Env, userId: string) {
  const ns = env.DO_JURISDICTION ? env.CHANNELS.jurisdiction(env.DO_JURISDICTION as DurableObjectJurisdiction) : env.CHANNELS;
  return ns.get(ns.idFromName(`user:${userId}`));
}

/** Sends messages to all devices of the given people. Never fails the request that caused it. */
export async function publish(env: Env, userIds: Iterable<string>, messages: LiveMessage[]): Promise<void> {
  const results = await Promise.allSettled([...new Set(userIds)].map(async (id) => channel(env, id).publish(messages)));
  for (const r of results) if (r.status === 'rejected') console.warn('Channel not reached', r.reason);
}
