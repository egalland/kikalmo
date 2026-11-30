import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push';
import { waitUntil } from 'cloudflare:workers';

export type PushType = 'message' | 'friend';
export type PushPreferences = { message: boolean; friend: boolean; quiet: boolean };
const defaults: PushPreferences = { message: true, friend: true, quiet: false };

export function parsePushPreferences(value: unknown): PushPreferences | null {
  if (!value || typeof value !== 'object') return null;
  const { message, friend, quiet } = value as Partial<PushPreferences>;
  return typeof message === 'boolean' && typeof friend === 'boolean' && typeof quiet === 'boolean'
    ? { message, friend, quiet } : null;
}
const providers = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
const tables = new WeakMap<D1Database, Promise<unknown>>();

function endpointAllowed(value: string) {
  try {
    const url = new URL(value);
    return value.length <= 1024 && url.protocol === 'https:' && providers.has(url.hostname)
      && !url.port && !url.username && !url.password && !url.hash && url.pathname.length > 1;
  } catch { return false; }
}

export function parseSubscription(value: unknown): PushSubscription | null {
  if (!value || typeof value !== 'object') return null;
  const { endpoint, keys } = value as Partial<PushSubscription>;
  if (typeof endpoint !== 'string' || !endpointAllowed(endpoint) || !keys ||
      typeof keys.p256dh !== 'string' || !/^B[A-Za-z0-9_-]{86}$/.test(keys.p256dh) ||
      typeof keys.auth !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(keys.auth)) return null;
  return { endpoint, expirationTime: null, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

export function vapidKeys(env: Cloudflare.Env): VapidKeys | null {
  if (!env.KIKALMO_PUSH_PUBLIC_KEY || !env.KIKALMO_PUSH_PRIVATE_KEY) return null;
  return {
    publicKey: env.KIKALMO_PUSH_PUBLIC_KEY,
    privateKey: env.KIKALMO_PUSH_PRIVATE_KEY,
    subject: 'https://kikalmo.emmanuel-galland117.chatgpt.site/',
  };
}

export function ensurePushTable(db: D1Database) {
  let ready = tables.get(db);
  if (!ready) {
    ready = db.batch([db.prepare(`CREATE TABLE IF NOT EXISTS browser_push (
      endpoint TEXT PRIMARY KEY NOT NULL, token TEXT NOT NULL UNIQUE REFERENCES account_sessions(token) ON DELETE CASCADE,
      p256dh TEXT NOT NULL, auth TEXT NOT NULL, updated_at INTEGER NOT NULL,
      last_friend INTEGER NOT NULL DEFAULT 0, last_message INTEGER NOT NULL DEFAULT 0
    )`), db.prepare(`CREATE TABLE IF NOT EXISTS browser_push_options (
      token TEXT PRIMARY KEY NOT NULL REFERENCES account_sessions(token) ON DELETE CASCADE,
      message INTEGER NOT NULL, friend INTEGER NOT NULL, quiet INTEGER NOT NULL
    )`)]).catch(error => { tables.delete(db); throw error; });
    tables.set(db, ready);
  }
  return ready;
}

export async function detachPush(db: D1Database, token: string) {
  await ensurePushTable(db);
  await db.prepare('DELETE FROM browser_push WHERE token=?').bind(token).run();
}

export async function readPushPreferences(db: D1Database, token: string): Promise<PushPreferences> {
  await ensurePushTable(db);
  const row = await db.prepare('SELECT message,friend,quiet FROM browser_push_options WHERE token=?')
    .bind(token).first<{ message: number; friend: number; quiet: number }>();
  return row ? { message: !!row.message, friend: !!row.friend, quiet: !!row.quiet } : defaults;
}

export async function savePushPreferences(db: D1Database, token: string, preferences: PushPreferences) {
  await ensurePushTable(db);
  await db.prepare(`INSERT INTO browser_push_options(token,message,friend,quiet) VALUES(?,?,?,?)
    ON CONFLICT(token) DO UPDATE SET message=excluded.message,friend=excluded.friend,quiet=excluded.quiet`)
    .bind(token, Number(preferences.message), Number(preferences.friend), Number(preferences.quiet)).run();
}

async function notify(db: D1Database, player: string, type: PushType, keys: VapidKeys) {
  await ensurePushTable(db);
  const now = Date.now();
  const column = type === 'friend' ? 'last_friend' : 'last_message';
  const cooldown = type === 'friend' ? 60_000 : 15_000;
  const rows = await db.prepare(`UPDATE browser_push SET ${column}=?
    WHERE endpoint IN (
      SELECT b.endpoint FROM browser_push b JOIN account_sessions s ON s.token=b.token
      LEFT JOIN browser_push_options p ON p.token=b.token
      WHERE s.player=? AND s.expires_at>? AND b.${column}<=? AND COALESCE(p.${type},1)=1
      ORDER BY b.updated_at DESC LIMIT 12
    ) RETURNING endpoint,p256dh,auth,
      COALESCE((SELECT quiet FROM browser_push_options p WHERE p.token=browser_push.token),0) AS quiet`).bind(now, player, now, now - cooldown)
    .all<{ endpoint: string; p256dh: string; auth: string; quiet: number }>();

  await Promise.allSettled(rows.results.map(async row => {
    const subscription = parseSubscription({ endpoint: row.endpoint, keys: row });
    if (!subscription) return;
    const request = await buildPushPayload({ data: { type, silent: !!row.quiet }, options: { ttl: 900, topic: type } }, subscription, keys);
    const response = await fetch(row.endpoint, { ...request, redirect: 'error', signal: AbortSignal.timeout(5000) });
    await response.body?.cancel();
    if (response.status === 404 || response.status === 410) {
      await db.prepare('DELETE FROM browser_push WHERE endpoint=? AND p256dh=? AND auth=?')
        .bind(row.endpoint, row.p256dh, row.auth).run();
    }
  }));
}

export function queuePush(env: Cloudflare.Env, player: string, type: PushType) {
  const keys = vapidKeys(env);
  if (keys && env.DB) waitUntil(notify(env.DB, player, type, keys).catch(() => {}));
}
