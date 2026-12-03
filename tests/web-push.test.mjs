import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const asModule = value => 'data:text/javascript;base64,' + Buffer.from(value).toString('base64');
const source = readFileSync('lib/web-push.ts', 'utf8')
  .replace("'cloudflare:workers'", JSON.stringify(asModule('export const waitUntil = promise => { globalThis.pendingPush=promise; };')))
  .replace("'@block65/webcrypto-web-push'", JSON.stringify(import.meta.resolve('@block65/webcrypto-web-push')));
const { parseSubscription, parsePushPreferences, readPushPreferences, savePushPreferences, ensurePushTable, queuePush, queueRewardPush, saveRewardPush, readRewardPush, sendTestPush } = await import(asModule(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText));

function keyPair() {
  const key = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' });
  return {
    public: Buffer.concat([Buffer.from([4]), Buffer.from(key.x, 'base64url'), Buffer.from(key.y, 'base64url')]).toString('base64url'),
    private: key.d,
  };
}

const server = keyPair();
const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-device',
  keys: { p256dh: keyPair().public, auth: randomBytes(16).toString('base64url') },
};
assert.equal(parseSubscription(subscription).endpoint, subscription.endpoint);
assert.equal(parseSubscription({ ...subscription, endpoint: 'https://test.local/' }), null);
assert.equal(parseSubscription({ ...subscription, keys: { ...subscription.keys, auth: '' } }), null);

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(`
  PRAGMA foreign_keys=ON;
  CREATE TABLE account_sessions(token TEXT PRIMARY KEY,player TEXT NOT NULL,expires_at INTEGER NOT NULL);
  CREATE TABLE economy_ledger(id TEXT PRIMARY KEY,player TEXT,currency TEXT,delta INTEGER,item INTEGER);
  CREATE TABLE notification_reads(player TEXT,notification_id TEXT,PRIMARY KEY(player,notification_id));
`);
const db = { async batch(statements) { return Promise.all(statements.map(statement => statement.run())); }, prepare(query) {
  function bound(args = []) {
    return {
      bind(...values) { return bound(values); },
      async run() { return sqlite.prepare(query).run(...args); },
      async first() { return sqlite.prepare(query).get(...args) ?? null; },
      async all() { return { results: sqlite.prepare(query).all(...args) }; },
    };
  }
  return bound();
} };
await ensurePushTable(db);
const sent = [];
let providerStatus = 201;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  sent.push({ url, init });
  return new Response(null, { status: providerStatus });
};
const env = { DB: db, KIKALMO_PUSH_PUBLIC_KEY: server.public, KIKALMO_PUSH_PRIVATE_KEY: server.private };
async function send(player, type) {
  queuePush(env, player, type);
  await globalThis.pendingPush;
}
try {
  sqlite.prepare('INSERT INTO account_sessions VALUES(?,?,?)').run('test-session', 'recipient', Date.now() + 3600000);
  sqlite.prepare('INSERT INTO browser_push(endpoint,token,p256dh,auth,updated_at) VALUES(?,?,?,?,?)')
    .run(subscription.endpoint, 'test-session', subscription.keys.p256dh, subscription.keys.auth, Date.now());
  assert.deepEqual(await readPushPreferences(db, 'test-session'), { message: true, friend: true, quiet: false });
  assert.equal(parsePushPreferences({ message: 'yes', friend: true, quiet: false }), null);
  assert.equal(parsePushPreferences({ message: true, friend: true }), null);
  await send('another-player', 'friend');
  assert.equal(sent.length, 0);
  await send('recipient', 'friend');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, subscription.endpoint);
  assert.equal(sent[0].init.redirect, 'error');
  assert.equal(sent[0].init.headers['content-encoding'], 'aes128gcm');
  assert.match(sent[0].init.headers.authorization, /^vapid /);
  assert.equal(sent[0].init.body.byteLength, 4096);
  await send('recipient', 'friend');
  assert.equal(sent.length, 1, 'Repeated friend notifications are throttled.');
  await savePushPreferences(db, 'test-session', { message: false, friend: true, quiet: true });
  assert.deepEqual(await readPushPreferences(db, 'test-session'), { message: false, friend: true, quiet: true });
  await send('recipient', 'message');
  assert.equal(sent.length, 1, 'A disabled category does not reach the provider.');
  await savePushPreferences(db, 'test-session', { message: true, friend: false, quiet: true });
  await send('recipient', 'message');
  assert.equal(sent.length, 2);
  const day = offset => new Date(Date.now() - offset * 86400000).toISOString().slice(0,10);
  const credit = offset => sqlite.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,NULL)')
    .run('daily:' + day(offset) + ':recipient','recipient','daily',3);
  async function reward(token) {
    queueRewardPush(env, token);
    await globalThis.pendingPush;
  }
  credit(2);
  await reward('test-session');
  assert.equal(sent.length, 2, 'a device has to opt in to stars');
  assert.equal(await readRewardPush(db, 'test-session'), null);
  await saveRewardPush(db, 'test-session', true, true);
  await reward('test-session');
  assert.equal(sent.length, 3, 'an existing unread star is recovered by the push path');
  await reward('test-session');
  assert.equal(sent.length, 3, 'no second delivery for the same day');
  credit(1);
  sqlite.prepare('INSERT INTO notification_reads VALUES(?,?)').run('recipient', 'reward:'+day(1));
  await reward();
  assert.equal(sent.length, 3, 'background sweep skips rewards already read');
  sqlite.prepare('DELETE FROM notification_reads').run();
  await saveRewardPush(db, 'test-session', false);
  await saveRewardPush(db, 'test-session', true, true);
  assert.equal(await readRewardPush(db, 'test-session'), false, 'migration cannot override an explicit opt-out');
  await reward('test-session');
  assert.equal(sent.length, 3);
  await saveRewardPush(db, 'test-session', true);
  providerStatus = 503;
  await reward('test-session');
  assert.equal(sent.length, 4);
  const delivery = () => sqlite.prepare('SELECT last_day,retry_at FROM browser_push_rewards WHERE token=?').get('test-session');
  assert.equal(delivery().last_day, day(2), 'a failed push must remain eligible');
  assert.ok(delivery().retry_at > Date.now());
  await reward('test-session');
  assert.equal(sent.length, 4, 'there is a retry delay after a provider failure');
  sqlite.prepare('UPDATE browser_push_rewards SET retry_at=0').run();
  providerStatus = 201;
  await reward('test-session');
  assert.equal(delivery().last_day, day(1));
  assert.equal(sent.length, 5);
  assert.equal(await sendTestPush(env, 'test-session'), 'accepted');
  assert.equal(await sendTestPush(env, 'test-session'), 'cooldown');
  assert.equal(sent.length, 6);
  sqlite.prepare('DELETE FROM account_sessions WHERE token=?').run('test-session');
  assert.equal(sqlite.prepare('SELECT count(*) n FROM browser_push').get().n, 0);
  await send('recipient', 'message');
  assert.equal(sent.length, 6);
} finally {
  globalThis.fetch = originalFetch;
  delete globalThis.pendingPush;
  sqlite.close();
}

const handlers = {};
let displayed, opened, completed;
runInNewContext(readFileSync('public/sw.js', 'utf8'), {
  URL,
  self: {
    location: { origin: 'https://kikalmo.test' },
    addEventListener: (name, handler) => { handlers[name] = handler; },
    registration: { showNotification: (title, options) => { displayed = { title, options }; } },
    clients: { matchAll: async () => [], openWindow: url => { opened = url; } },
  },
});
handlers.push({ data: { json: () => ({ type: 'message', silent: true }) }, waitUntil: promise => { completed = promise; } });
await completed;
assert.equal(displayed.title, 'Kikalmo');
assert.equal(displayed.options.data.type, 'message');
assert.equal(displayed.options.silent, true);
handlers.notificationclick({
  notification: { data: { type: 'message' }, close() {} },
  waitUntil: promise => { completed = promise; },
});
await completed;
assert.equal(opened, 'https://kikalmo.test/?messages=1');

handlers.push({ data: { json: () => ({ type: 'reward' }) }, waitUntil: promise => { completed = promise; } });
await completed;
assert.equal(displayed.options.tag, 'kikalmo-reward');
assert.match(displayed.options.body, /étoiles du mot du jour/);
handlers.push({ data: { json: () => ({ type: 'test' }) }, waitUntil: promise => { completed = promise; } });
await completed;
assert.equal(displayed.options.tag, 'kikalmo-test');
