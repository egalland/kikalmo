import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import ts from 'typescript';
import {identityURI} from './account-modules.mjs';
import {economyURI, rankingURI} from './economy-modules.mjs';

const source = path => readFileSync(path, 'utf8');
const uri = code => 'data:text/javascript;base64,' + Buffer.from(ts.transpileModule(code, {
 compilerOptions: {module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022},
}).outputText).toString('base64');
const hashURI = uri(source('lib/analytics.ts').split('\n').find(line => line.startsWith('export async function playerHash')));
const notificationsURI = uri(source('lib/notifications.ts')
 .replace("'./analytics'", JSON.stringify(hashURI))
 .replace("'./daily-ranking'",  JSON.stringify(rankingURI))
 .replace("'./economy'", JSON.stringify(economyURI)));
const route = source('app/api/notifications/route.ts')
 .replace("'../../../lib/request-guards'", JSON.stringify(uri(source('lib/request-guards.ts'))))
 .replace("import { env } from 'cloudflare:workers';", 'const env = {DB:globalThis.notificationTestDB};')
 .replace("'../../../lib/account-identity'", JSON.stringify(identityURI))
 .replace("'../../../lib/admin-auth'", JSON.stringify(uri(source('lib/admin-auth.ts'))))
 .replace("'../../../lib/notifications'", JSON.stringify(notificationsURI))
 .replace("'../../../lib/player-showcase'",JSON.stringify(uri("export const checkRoomBadges=(...args)=>globalThis.roomBadgeCheck(...args),refreshBadgeRewards=async()=>{},showcaseError=()=>{};")));

const sql = new DatabaseSync(':memory:');
for (const file of readdirSync('drizzle').filter(file => file.endsWith('.sql')).sort()) sql.exec(source('drizzle/' + file));
let settlements = 0;
globalThis.notificationTestDB = {prepare(query) {
 return {bind(...args) {
  const stmt = sql.prepare(query);
  return {
   first: () => stmt.get(...args), all: () => ({results:stmt.all(...args)}),
   run: () => {
    if (query.startsWith('INSERT OR IGNORE INTO economy_ledger(')) settlements++;
    return {meta:stmt.run(...args)};
   },
  };
 }};
}};
const api = await import(uri(route));
const owner = crypto.randomUUID(), other = crypto.randomUUID(), peer = crypto.randomUUID();
const firstDevice = crypto.randomUUID(), secondDevice = crypto.randomUUID();
const base = 'https://example.test';
const day = '2026-11-19';
let now = Date.parse('2026-11-19T22:59:59Z'); // Still the 19th in Paris.
Date.now = () => now;
function request(player, query='', body, origin=base) {
 return new Request(base + '/api/notifications' + query, {
  method: body ? 'POST' : 'GET',
  headers: {Origin:origin, Cookie: player ? 'sv_player=' + player : '', 'Content-Type':'application/json'},
  ...(body ? {body:JSON.stringify(body)} : {}),
 });
}
const feed = async token => (await api.GET(request(token))).json();
const summary = async token => (await api.GET(request(token, '?summary=1'))).json();
const device = async token => (await api.GET(request(token, '?summary=1&device=1'))).json();
const mark = async (token, ids, view) => api.POST(request(token, '', {action:'read', ids, view:view ?? (await feed(token)).view}));
const insertDaily = sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,tries,started_at,solved_at,last_seen) VALUES(?,?,?,?,?,?,?,?,?,?)');
const insertCredit = sql.prepare('INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) VALUES(?,?,?,?,NULL,?)');
sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES(?,?,?,?,?)').run(owner,owner,owner,'{}',now);
for (const device of [firstDevice,secondDevice]) sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES(?,?,?,?)').run(device,owner,now,now + 20*86400000);
for (const [player,code,name] of [[owner,'AAAAAAAAAAAAAAAA','Ada'],[other,'BBBBBBBBBBBBBBBB','Basile'],[peer,'CCCCCCCCCCCCCCCC','Clara']]) {
 sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(player,code,name,'{}',now);
}
const old = now - 108*86400000;
sql.prepare('INSERT INTO friend_links(requester,recipient,status,created_at) VALUES(?,?,?,?)').run(peer,owner,'pending',old);
for (const [player,tries,solved] of [[owner,2,now-20000],[peer,1,now-21000],[other,0,null]]) {
 insertDaily.run(day+':'+player,day,player,'joueur','{}','{}',tries,now-40000,solved,now);
}
for (const prefix of ['advent:', 'gift:', 'price-adjustment:']) insertCredit.run(prefix+'example',owner,'daily',50,now);
insertCredit.run('daily:2026-07-01:'+owner,owner,'daily',5,now); // Old challenge settled late.
insertCredit.run('daily:2026-11-18:'+peer,owner,'daily',5,now); // A mismatched key must never appear.

const reqId = 'friend:CCCCCCCCCCCCCCCC:' + old;
const initial = await feed(firstDevice);
assert.match(initial.view,/^[a-f0-9]{64}$/);
assert.deepEqual(initial,{view:initial.view,items:[{id:reqId,kind:'friend_request',createdAt:old,read:false,code:'CCCCCCCCCCCCCCCC',name:'Clara'}],unreadCount:1});
assert.deepEqual(await summary(firstDevice),{unreadCount:1});
assert.deepEqual(await device(firstDevice),{unreadCount:1,rewards:0,latestReward:null,friends:1});
const peerView = (await feed(peer)).view;
assert.notEqual(peerView,initial.view);
assert.deepEqual(await feed(peer),{view:peerView,items:[],unreadCount:0},'outgoing request does not notify sender');
assert.deepEqual(await feed(null),{view:null,items:[],unreadCount:0});
assert.equal((await api.GET(request(firstDevice))).headers.get('Cache-Control'), 'private, no-store');
assert.equal(settlements,0);
now += 1000; // 00:00 Europe/Paris. The badge alone must trigger any outstanding credit.
assert.deepEqual(await summary(secondDevice),{unreadCount:2});
assert.deepEqual(await device(secondDevice),{unreadCount:2,rewards:1,latestReward:day,friends:1});
assert.equal(settlements,1);
const closed = await feed(firstDevice);
const reward = closed.items[0];
assert.deepEqual(reward,{id:'reward:'+day,kind:'daily_reward',day,createdAt:now,stars:3,read:false});
assert.equal((await feed(peer)).items[0].stars,5);
assert.equal(settlements,1,'refresh does not rerun ranking');
assert.ok(!JSON.stringify(closed).includes(owner));
assert.deepEqual((await feed(other)).items,[],'zero guesses cannot earn a participation prize');

assert.equal((await api.POST(request(firstDevice,'',{action:'read',ids:[reqId]},'https://other.test'))).status,403);
assert.equal((await mark(null,[reqId])).status,401);
assert.equal((await mark(peer,[reward.id],initial.view)).status,409,'stale view cannot mark the same challenge for another account');
assert.deepEqual(await summary(peer),{unreadCount:1});
assert.equal((await api.POST(request(firstDevice,'',{action:'read',ids:[reward.id]}))).status,409);
assert.equal((await mark(other,[reqId,'invented'])).status,200);
assert.equal((await mark(firstDevice,Array(513).fill(reqId))).status,400);
const read = await (await mark(firstDevice,[reqId,reward.id,'invented'])).json();
assert.equal(read.unreadCount,0);
assert.equal(read.items.length,2,'marking read keeps the request actionable and the reward visible');
assert.deepEqual(await summary(secondDevice),{unreadCount:0},'read state follows account across devices');
assert.deepEqual(await device(secondDevice),{unreadCount:0,rewards:0,latestReward:null,friends:0});
await mark(secondDevice,[reqId,reward.id]);
assert.equal(sql.prepare('SELECT count(*) AS n FROM notification_reads').get().n,2);
assert.deepEqual(await summary(peer),{unreadCount:1});

sql.prepare("UPDATE friend_links SET status='accepted' WHERE requester=? AND recipient=?").run(peer,owner);
assert.deepEqual((await feed(firstDevice)).items.map(i=>i.kind),['daily_reward']);
sql.prepare("UPDATE friend_links SET created_at=?,status='pending' WHERE requester=? AND recipient=?").run(now,peer,owner);
assert.deepEqual(await summary(firstDevice),{unreadCount:1},'a new request from the same sender is a distinct event');
sql.prepare('INSERT INTO friend_blocks(owner,target) VALUES(?,?)').run(peer,owner);
assert.deepEqual(await summary(firstDevice),{unreadCount:0});
console.log('Verified Paris rollover, exact earned stars, duplicate settlement, guest/account privacy, scope of reads, cross-device receipts, stale invitations and 90-day reward history.');

const retired=['saisons-des-mots:1','sans-manquer:2','semaines:5'];
for(const [i,award] of retired.entries())insertCredit.run('badge:v1:'+owner+':'+award,owner,'daily',[10,20,160][i],now);
assert.deepEqual(await summary(firstDevice),{unreadCount:0});
assert.equal((await device(secondDevice)).unreadCount,0);
const oldFeed=await (await mark(firstDevice,retired.map(award=>'badge:'+award))).json();
assert.deepEqual(oldFeed.items.map(item=>item.kind),['daily_reward']);
assert.equal(sql.prepare("SELECT count(*) AS n FROM notification_reads WHERE notification_id LIKE 'badge:%'").get().n,0);
assert.equal(sql.prepare("SELECT sum(delta) AS stars FROM economy_ledger WHERE player=? AND id LIKE 'badge:v1:%'").get(owner).stars,190);

insertCredit.run('badge:v1:'+owner+':rendez-vous:3',owner,'daily',20,now);
insertCredit.run('badge:v1:'+owner+':cinema:1',owner,'room',20,now);
const badgeFeed=await feed(firstDevice);
const badgeItems=badgeFeed.items.filter(item=>item.kind==='badge_reward');
assert.deepEqual(badgeItems,[
 {id:'badge:rendez-vous:3',kind:'badge_reward',badgeId:'rendez-vous',tier:3,currency:'daily',amount:20,read:false,createdAt:now,costumeIds:[]},
 {id:'badge:cinema:1',kind:'badge_reward',badgeId:'cinema',tier:1,currency:'room',amount:20,read:false,createdAt:now,costumeIds:[]},
]);
assert.ok(!JSON.stringify(badgeFeed).includes(owner));
assert.ok(!(await feed(peer)).items.some(item=>item.kind==='badge_reward'));
assert.equal((await device(secondDevice)).unreadCount,2);
assert.equal((await (await mark(secondDevice,badgeItems.map(item=>item.id))).json()).unreadCount,0);

insertCredit.run('mission:'+owner+':2026-12-14:focus',owner,'daily',3,now);
const mission=(await feed(firstDevice)).items.find(item=>item.kind==='mission_reward');
assert.deepEqual(mission,{id:'mission:2026-12-14:focus',kind:'mission_reward',title:'Salons de la semaine',currency:'daily',amount:3,createdAt:now,read:false});
assert.equal((await (await mark(secondDevice,[mission.id])).json()).unreadCount,0);
const insertCostume=sql.prepare('INSERT INTO economy_ledger (id,player,currency,delta,item,created_at) VALUES(?,?,?,0,?,?)');
for (const [player,unlockTier] of [[owner,4],[peer,5]]){
 for (const [badge,costume,currency] of [['habitue',245,'room'],['chasseur',246,'room'],['premiere-marche',247,'daily']]){
  for (const tier of [4,5]){
   const award='badge:v1:'+player+':'+badge+':'+tier;
   insertCredit.run(award,player,currency,20,now);
   if(tier===unlockTier)insertCostume.run('badge-costume:'+award+':'+costume,player,currency,costume,now);
  }
 }
 const items=(await feed(player===owner?firstDevice:peer)).items;
 for(const [badge,item] of [['habitue',245],['chasseur',246],['premiere-marche',247]])for(const tier of [4,5]){
  assert.deepEqual(items.find(event=>event.id==='badge:'+badge+':'+tier).costumeIds,tier===unlockTier?[item]:[]);
 }
}
const egg='badge:v1:'+owner+':oeuf-365:1';
insertCredit.run(egg,owner,'daily',20,now);
for(const id of [235,236])insertCostume.run('badge-costume:'+egg+':'+id,owner,'daily',id,now);
assert.deepEqual((await feed(firstDevice)).items.find(item=>item.id==='badge:oeuf-365:1').costumeIds,[235,236]);

const checkBody={action:'room-badges',room:'quiz-general',game:'en-cours'};
const checkRoom=body=>api.POST(request(firstDevice,'',{...checkBody,...body}));
const progress={round:1,badges:[{id:'quiz-cinema',value:9,tier:0}]};
const awards=[{id:'badge:quiz-cinema:1',tier:1}];
const checks=[];
globalThis.roomBadgeCheck=async(db,player,room,game,round)=>{
 checks.push([db,player,room,game,round]);
 if(round===1)return {awards:[],progress};
 if(round===10)return {awards,progress:{round:10,badges:[{id:'quiz-cinema',value:10,tier:1}]}};
 return {awards:[]};
};
try{
 for(const round of [0,11,1.5,'1',null])assert.equal((await checkRoom({round})).status,400);
 assert.equal((await api.POST(request(null,'',checkBody))).status,401);
 assert.equal(checks.length,0);
 const result=await checkRoom({round:1,player:other});
 assert.equal(result.headers.get('Cache-Control'),'private, no-store');
 assert.deepEqual(await result.json(),{awards:[],progress,view:null});
 assert.deepEqual(checks[0],[globalThis.notificationTestDB,owner,checkBody.room,checkBody.game,1]);
 assert.deepEqual(await (await checkRoom({round:10})).json(),{
  awards,progress:{round:10,badges:[{id:'quiz-cinema',value:10,tier:1}]},view:initial.view,
 });
 assert.deepEqual(await (await checkRoom({})).json(),{awards:[],view:null});
 assert.equal(checks.length,3);
}finally{delete globalThis.roomBadgeCheck;}

// A re-earned tier has a separate read receipt, even with an older identical badge.
insertCredit.run('badge:v1:'+owner+':general:1',owner,'room',20,now);
await mark(firstDevice,['badge:general:1']);
insertCredit.run('badge:v1:'+owner+':general:1:v2',owner,'room',20,now+1);
const generalNotes=(await feed(secondDevice)).items.filter(n=>n.badgeId==='general');
assert.deepEqual(generalNotes.map(n=>[n.id,n.tier,n.amount,n.read]),[
 ['badge:general:1:v2',1,20,false],['badge:general:1',1,20,true],
]);
await mark(firstDevice,['badge:general:1:v2']);
assert.ok((await feed(secondDevice)).items.filter(n=>n.badgeId==='general').every(n=>n.read));
