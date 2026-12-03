import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push';
import { waitUntil } from 'cloudflare:workers';

export type PushType = 'message' | 'friend';
type PushNotice = PushType | 'reward' | 'test';
type PushDevice = { endpoint: string; p256dh: string; auth: string; quiet: number };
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
    )`), db.prepare(`CREATE TABLE IF NOT EXISTS browser_push_rewards (
      token TEXT PRIMARY KEY NOT NULL REFERENCES account_sessions(token) ON DELETE CASCADE,
      enabled INTEGER, last_day TEXT NOT NULL DEFAULT '', retry_at INTEGER NOT NULL DEFAULT 0,
      last_test INTEGER NOT NULL DEFAULT 0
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

  await Promise.allSettled(rows.results.map(row => deliver(db, row, type, keys)));
}

async function deliver(db: D1Database, row: PushDevice, type: PushNotice, keys: VapidKeys) {
  const subscription = parseSubscription({ endpoint: row.endpoint, keys: row });
  if (!subscription) return false;
  const request = await buildPushPayload({
    data: { type, silent: !!row.quiet }, options: { ttl: type === 'reward' ? 86400 : 900, topic: type },
  }, subscription, keys);
  const response = await fetch(row.endpoint, { ...request, redirect: 'error', signal: AbortSignal.timeout(5000) });
  await response.body?.cancel();
  if (response.status === 404 || response.status === 410) {
    await db.prepare('DELETE FROM browser_push WHERE endpoint=? AND p256dh=? AND auth=?')
      .bind(row.endpoint, row.p256dh, row.auth).run();
  }
  return response.ok;
}

export async function readRewardPush(db: D1Database, token: string) {
  await ensurePushTable(db);
  const row = await db.prepare('SELECT enabled FROM browser_push_rewards WHERE token=?')
    .bind(token).first<{ enabled: number }>();
  return row?.enabled == null ? null : row.enabled === 1;
}

export async function saveRewardPush(db: D1Database, token: string, enabled: boolean, legacy = false) {
  await ensurePushTable(db);
  await db.prepare(`INSERT INTO browser_push_rewards(token,enabled) VALUES(?,?)
    ON CONFLICT(token) DO UPDATE SET enabled=excluded.enabled${legacy ? ' WHERE browser_push_rewards.enabled IS NULL' : ''}`)
    .bind(token, Number(enabled)).run();
  return await readRewardPush(db, token);
}

const parisDay = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'});
let nextSweep = 0;

async function sendUnreadRewards(db: D1Database, keys: VapidKeys, token?: string) {
  await ensurePushTable(db);
  const now = Date.now(), today = parisDay.format(now);
  const firstDay = new Date(Date.parse(today + 'T00:00:00Z') - (token ? 90 : 3) * 86400000)
    .toISOString().slice(0, 10);
  const { results } = await db.prepare(`SELECT p.token, b.endpoint, b.p256dh, b.auth,
    COALESCE(o.quiet,0) AS quiet, max(substr(e.id,7,10)) AS day
    FROM browser_push_rewards p JOIN browser_push b ON b.token=p.token
    JOIN account_sessions s ON s.token=p.token
    JOIN economy_ledger e ON e.player=s.player AND e.currency='daily'
      AND e.id>='daily:'||?||':' AND e.id<'daily:'||?||':'
    LEFT JOIN browser_push_options o ON o.token=p.token
    LEFT JOIN notification_reads r ON r.player=s.player AND r.notification_id='reward:'||substr(e.id,7,10)
    WHERE p.enabled=1 AND p.retry_at<=? AND s.expires_at>?
      AND e.delta>0 AND e.item IS NULL AND e.id='daily:'||substr(e.id,7,10)||':'||s.player
      AND substr(e.id,7,10)>p.last_day AND r.notification_id IS NULL
      ${token ? 'AND p.token=?' : ''}
    GROUP BY p.token ORDER BY p.retry_at,p.token LIMIT 30`)
    .bind(firstDay, today, now, now, ...(token ? [token] : []))
    .all<PushDevice & {token: string; day: string}>();
  await Promise.allSettled(results.map(async row => {
    // Claim the delivery before making the network call. An outage leaves it eligible for retry.
    const retryAt = now + 5 * 60_000;
    const claimed = await db.prepare(`UPDATE browser_push_rewards SET retry_at=? WHERE token=?
      AND enabled=1 AND last_day<? AND retry_at<=?
      AND EXISTS (SELECT 1 FROM browser_push b JOIN account_sessions s ON b.token=s.token
        WHERE b.token=browser_push_rewards.token AND b.endpoint=? AND s.expires_at>?
        AND NOT EXISTS (SELECT 1 FROM notification_reads r WHERE r.player=s.player AND r.notification_id=?))
      RETURNING token`).bind(retryAt, row.token, row.day, now, row.endpoint, now, 'reward:' + row.day).first();
    if (!claimed || !await deliver(db, row, 'reward', keys)) return;
    await db.prepare('UPDATE browser_push_rewards SET last_day=?,retry_at=0 WHERE token=? AND retry_at=?')
      .bind(row.day, row.token, retryAt).run();
  }));
}

export function queueRewardPush(env: Cloudflare.Env, token?: string) {
  const keys = vapidKeys(env);
  if (!keys || !env.DB) return;
  if (!token) {
    const now = Date.now();
    if (nextSweep > now) return;
    nextSweep = now + 60_000;
  }
  waitUntil(sendUnreadRewards(env.DB, keys, token).catch(() => {}));
}

export async function sendTestPush(env: Cloudflare.Env, token: string) {
  const keys = vapidKeys(env), db = env.DB;
  if (!keys || !db) return 'unavailable';
  await ensurePushTable(db);
  const row = await db.prepare('SELECT endpoint,p256dh,auth,0 AS quiet FROM browser_push WHERE token=?')
    .bind(token).first<PushDevice>();
  if (!row) return 'missing';
  const now = Date.now();
  const claimed = await db.prepare(`INSERT INTO browser_push_rewards(token,enabled,last_test) VALUES(?,NULL,?)
    ON CONFLICT(token) DO UPDATE SET last_test=excluded.last_test
    WHERE browser_push_rewards.last_test<=? RETURNING token`)
    .bind(token, now, now - 60_000).first();
  if (!claimed) return 'cooldown';
  return await deliver(db, row, 'test', keys) ? 'accepted' : 'unavailable';
}

export function queuePush(env: Cloudflare.Env, player: string, type: PushType) {
  const keys = vapidKeys(env);
  if (keys && env.DB) waitUntil(notify(env.DB, player, type, keys).catch(() => {}));
}
