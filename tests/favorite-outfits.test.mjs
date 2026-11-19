import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import ts from 'typescript';
import {identityURI} from './account-modules.mjs';
import {economyURI} from './economy-modules.mjs';

const compile = source => ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022}}).outputText;
const uri = source => 'data:text/javascript;base64,' + Buffer.from(compile(source)).toString('base64');
const profileURI = uri(readFileSync('lib/profile.ts', 'utf8'));
const outfitURI = uri(readFileSync('lib/favorite-outfits.ts', 'utf8').replace("'./profile'", JSON.stringify(profileURI)));
const analyticsURI = uri(readFileSync('lib/analytics.ts', 'utf8').split('\n').find(line => line.startsWith('export async function playerHash')));
const modules = {
 'account-identity': identityURI, 'admin-auth': uri(readFileSync('lib/admin-auth.ts','utf8')), analytics: analyticsURI,
 economy: economyURI, 'favorite-outfits': outfitURI, profile: profileURI,
};
const sql = new DatabaseSync(':memory:');
for (const file of readdirSync('drizzle').filter(file => file.endsWith('.sql')).sort()) sql.exec(readFileSync('drizzle/' + file, 'utf8'));
globalThis.outfitDB = {prepare(query) {
 return {bind(...values) {
  const stmt = sql.prepare(query);
  return {
   all: () => ({results: stmt.all(...values)}), first: () => stmt.get(...values),
   run: () => ({meta: stmt.run(...values)}),
  };
 }};
}};
let source = readFileSync('app/api/outfits/route.ts', 'utf8').replace("import {env} from 'cloudflare:workers';", 'const env={DB:globalThis.outfitDB};');
for (const [name, value] of Object.entries(modules)) source = source.replace("'../../../lib/" + name + "'", JSON.stringify(value));
const api = await import(uri(source));
const {DEFAULT_AVATAR} = await import(profileURI);
const {MAX_OUTFITS, guestOutfits, outfitOwned} = await import(outfitURI);
const {playerHash} = await import(analyticsURI);

function makePlayer() {
 const player = crypto.randomUUID();
 sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES(?,?,?,?,?)').run(player, player, player, '{}', Date.now());
 return player;
}
async function device(player) {
 const token = crypto.randomUUID();
 sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES(?,?,?,?)').run(token, player, Date.now(), Date.now() + 60000);
 return {token, view: await playerHash('account-view:' + token)};
}
const call = async (session, change, origin = 'https://test.local') => {
 const req = new Request('https://test.local/api/outfits', {
  method: change ? 'POST' : 'GET',
  headers: {cookie: 'sv_player=' + session.token, 'X-Kikalmo-View': session.view, origin},
  body: change ? JSON.stringify(change) : undefined,
 });
 const res = await api[change ? 'POST' : 'GET'](req);
 return {status: res.status, data: await res.json()};
};
const save = (name, avatar = DEFAULT_AVATAR, id = crypto.randomUUID()) => ({action:'save', outfit:{name, avatar, id}});
const a = makePlayer(), b = makePlayer();
const [a1, a2, b1] = await Promise.all([device(a), device(a), device(b)]);
const guest = {token: crypto.randomUUID(), view: 'guest'};
const guest2 = {token: crypto.randomUUID(), view: 'guest'};
const summer = save(' Été ', {...DEFAULT_AVATAR, headwear: 17, color: '#8fe1dd'});
assert.equal((await call(a1, summer)).status, 409, 'Unowned accessories cannot be saved');
sql.prepare('INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) VALUES(?,?,?,?,?,?)').run('test-own', a, 'room', 0, 17, Date.now());
assert.equal((await call(a1, summer, 'https://other.local')).status, 403);
assert.equal((await call(a1, summer)).status, 200);
assert.equal((await call(a1, summer)).data.outfits.length, 1, 'Retrying does not create a duplicate');
assert.deepEqual((await call(a2)).data.outfits, [{...summer.outfit, name:'Été'}], 'Another device retrieves all outfit details');
assert.deepEqual((await call(b1)).data.outfits, []);
assert.equal((await call({...b1, view:a1.view}, summer)).status, 409, 'A stale browser view cannot write to another account');
assert.equal((await call(guest, summer)).status, 401);
assert.equal((await call(guest)).data.guestScope, (await call(guest)).data.guestScope);
assert.notEqual((await call(guest)).data.guestScope, (await call(guest2)).data.guestScope, 'Local guest presets use an identity-specific key');
const remove = {action:'remove',id:summer.outfit.id};
await call(b1, remove);
assert.equal((await call(a1)).data.outfits.length, 1);
assert.equal((await call(a2, remove)).status, 200);
assert.deepEqual((await call(a1)).data.outfits, []);
assert.equal((await call(a1, save('  '))).status, 400);
const concurrent = await Promise.all(Array.from({length:MAX_OUTFITS+3}, (_, i) => call(i % 2 ? a1 : a2, save('Tenue '+i))));
assert.equal(concurrent.filter(r=>r.status === 200).length, MAX_OUTFITS);
assert.equal((await call(a1)).data.outfits.length, MAX_OUTFITS);
sql.prepare('DELETE FROM player_accounts WHERE player=?').run(a);
assert.equal(sql.prepare('SELECT count(*) AS n FROM favorite_outfits').get().n, 0);

const local = new Map([['guest-one', JSON.stringify([summer.outfit])]]);
const storage = {getItem:key=>local.get(key) ?? null};
assert.equal(guestOutfits(storage, 'guest-one')[0].name, 'Été');
assert.deepEqual(guestOutfits(storage, 'guest-two'), []);
assert.ok(outfitOwned(DEFAULT_AVATAR, undefined));
assert.ok(outfitOwned(summer.outfit.avatar, [17]));
assert.ok(!outfitOwned(summer.outfit.avatar, []));
console.log('Passed favorite wardrobe ownership, device sync, origin, session and guest isolation, retries, concurrent limits, deletion and erasure.');
