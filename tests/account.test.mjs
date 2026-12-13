import {moderationURI} from './moderation-modules.mjs';
import {rankingURI} from './economy-modules.mjs';
import assert from 'node:assert/strict';import ts from 'typescript';import {readFileSync,readdirSync} from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {identityURI} from './account-modules.mjs';import {economyURI,cosmeticsURI,calendarURI,dailyBankURI} from './economy-modules.mjs';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText,uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
// Share the production fixtures across nested test modules; inlining the full
// catalogue in each encoded route makes the test consume hundreds of MB.
globalThis.accountQuizFixtures = {
  bank: JSON.parse(readFileSync('lib/question-bank.json','utf8')),
  clues: JSON.parse(readFileSync('lib/question-clues.json','utf8')),
  sources: JSON.parse(readFileSync('lib/question-clue-sources.json','utf8')),
};
const gameSource=readFileSync('lib/game.ts','utf8')
  .replace("import questionBank from './question-catalogue';",'const questionBank=globalThis.accountQuizFixtures.bank;')
  .replace("import questionClues from './question-clues.json';",'const questionClues=globalThis.accountQuizFixtures.clues;')
  .replace("import clueSources from './question-clue-sources.json';",'const clueSources=globalThis.accountQuizFixtures.sources;');
const gameURI=uri(compile(gameSource)),analyticsURI=uri(compile(readFileSync('lib/analytics.ts','utf8').replace("'./game'",JSON.stringify(gameURI)))),profileURI=uri(compile(readFileSync('lib/profile.ts','utf8'))),themesURI=uri(compile(readFileSync('lib/themes.ts','utf8'))),authURI=uri(compile(readFileSync('lib/admin-auth.ts','utf8')));
const dailyURI=uri(compile(readFileSync('lib/daily.ts','utf8').replace("'./game'",JSON.stringify(gameURI)).replace("import clues from './question-clues.json';",'const clues=globalThis.accountQuizFixtures.clues;')));
const friendsURI=uri(compile(readFileSync('lib/friends.ts','utf8').replace("'./themes'",JSON.stringify(themesURI)).replace("'./profile'",JSON.stringify(profileURI))));
const privacyURI=uri(compile(readFileSync('lib/privacy.ts','utf8').replace("'./account-identity'",JSON.stringify(identityURI)).replace("'./economy'",JSON.stringify(economyURI)).replace("'./daily'",JSON.stringify(calendarURI)).replace("'./analytics'",JSON.stringify(analyticsURI)).replace("'./game'",JSON.stringify(gameURI))));
const sql=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
let queue=Promise.resolve();const db={batch(statements){const task=queue.then(async()=>{sql.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}});queue=task.catch(()=>{});return task;},prepare(q){let values=[];return{bind(...v){values=v;return this},async first(){return sql.prepare(q).get(...values)||null},async all(){const s=sql.prepare(q);if(s.columns().length)return{results:s.all(...values)};const r=s.run(...values);return{results:[],meta:{changes:Number(r.changes)}}},async run(){const r=sql.prepare(q).run(...values);return{meta:{changes:Number(r.changes)}}}}}};globalThis.accountDB=db;
const personalURI=uri(compile(readFileSync('lib/player-stats.ts','utf8'))),statsURI=uri(compile(readFileSync('lib/stats.ts','utf8').replace("'./daily-ranking'",JSON.stringify(rankingURI)).replace("'./analytics'",JSON.stringify(analyticsURI))));
const giftsURI=uri(compile(readFileSync('lib/gifts.ts','utf8').replace("'./cosmetics'",JSON.stringify(cosmeticsURI))));
const outfitURI=uri(compile(readFileSync('lib/favorite-outfits.ts','utf8').replace("'./profile'",JSON.stringify(profileURI))));
const modules={'request-guards':uri(compile(readFileSync('lib/request-guards.ts','utf8'))),'favorite-outfits':outfitURI,'match-history':uri(compile(readFileSync('lib/match-history.ts','utf8'))),recovery:uri(compile(readFileSync('lib/recovery.ts','utf8'))),moderation:moderationURI,gifts:giftsURI,'player-stats':personalURI,'stats':statsURI,'account-identity':identityURI,'analytics':analyticsURI,'game':gameURI,'profile':profileURI,'economy':economyURI,'cosmetics':cosmeticsURI,'daily':dailyURI,'daily-ranking':rankingURI,'daily-bank':dailyBankURI,'friends':friendsURI,'themes':themesURI,'admin-auth':authURI,'privacy':privacyURI};
// Keep the fixed wallet fixture while checking which identity the wardrobe refreshes.
globalThis.accountBadgeRefreshes=[];
modules['player-showcase']=uri('export const refreshBadgeRewards=async (_db,player)=>{globalThis.accountBadgeRefreshes.push(player);},showcaseError=()=>{};');
async function route(name){let s=readFileSync('app/api/'+name+'/route.ts','utf8').replace("import {env} from 'cloudflare:workers';",'const env={DB:globalThis.accountDB,KIKALMO_ADMIN_SESSION_SECRET:"test-only",KIKALMO_RECOVERY_SECRET:"test-recovery-only"};');for(const [k,v]of Object.entries(modules))s=s.replaceAll("'../../../lib/"+k+"'",JSON.stringify(v)).replaceAll("'../../../../lib/"+k+"'",JSON.stringify(v));return await import(uri(compile(s)));}
const history=await route('history');
const api=await route('account'),economy=await route('economy'),friends=await route('friends'),messages=await route('messages'),daily=await route('daily'),game=await route('game'),privacy=await route('privacy'),statistics=await route('player-stats');const {playerHash}=await import(analyticsURI),{QUESTIONS}=await import(gameURI),{DEFAULT_AVATAR}=await import(profileURI),{resolvePlayer}=await import(identityURI);
const owner=crypto.randomUUID(),guest=crypto.randomUUID(),peer=crypto.randomUUID(),blocked=crypto.randomUUID(),now=Date.now(),day=(await import(calendarURI)).dailyDate(now),legacyKey='KK1_'+'A'.repeat(43),vault=await playerHash('stats-key:'+legacyKey),hash=await playerHash(owner),profile={version:1,name:'Original',avatar:{...DEFAULT_AVATAR,costume:39}};
for(const [id,name,code]of[[owner,'Original','A'.repeat(16)],[guest,'Invité','B'.repeat(16)],[peer,'Ami','C'.repeat(16)],[blocked,'Bloqué','D'.repeat(16)]])sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(id,code,name,JSON.stringify(DEFAULT_AVATAR),now);
for(const [id,p,c,delta,item]of[['earned',owner,'room',200,null],['bought',owner,'room',-60,39],['stars',owner,'daily',5,null],['guest-money',guest,'room',20,null]])sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run(id,p,c,delta,item,now);
sql.prepare("INSERT INTO friend_links VALUES(?,?,'accepted',?)").run(owner,peer,now);sql.prepare('INSERT INTO friend_blocks VALUES(?,?)').run(owner,blocked);
sql.prepare('INSERT INTO direct_messages VALUES(?,?,?,?,?,NULL)').run(crypto.randomUUID(),peer,owner,'Bonjour depuis ton ami',now);
sql.prepare('INSERT INTO personal_stat_keys VALUES(?,?,?)').run(vault,now,now);sql.prepare('INSERT INTO player_stat_links VALUES(?,?,?)').run(hash,vault,now);sql.prepare("INSERT INTO personal_events VALUES(?,?,?,?,?,?,?,'live')").run(hash,'historic',day,'cinema','guess_correct',1,now);
const puzzle={answer:'Ratatouille',theme:'cinema',wiki:'Ratatouille',hint:'Un chef inattendu à Paris.'};sql.prepare('INSERT INTO daily_challenges VALUES(?,?)').run(day,JSON.stringify(puzzle));sql.prepare('INSERT INTO daily_players(id,day,player,name,avatar,state,tries,solved_at,started_at,last_seen) VALUES(?,?,?,?,?,?,1,?,?,?)').run(day+':'+owner,day,owner,'Original',JSON.stringify(profile.avatar),JSON.stringify({guesses:[{id:'previous',text:puzzle.answer,result:'correct',at:now}]}),now,now,now);
const jarA=new Map([['sv_player',owner],['kk_stats',legacyKey],['kk_consent','v1-yes']]),jarB=new Map([['sv_player',guest]]);
function request(jar,method='GET',body,path='/api/account',origin='https://test.local'){return new Request('https://test.local'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')},...(body?{body:JSON.stringify(body)}:{})});}
async function call(api,jar,body,path='/api/account',origin){const req=request(jar,body?'POST':'GET',body,path,origin),res=await api[body?'POST':'GET'](req),data=await res.json();for(const c of res.headers.getSetCookie()){const [part]=c.split(';'),i=part.indexOf('='),key=part.slice(0,i),value=part.slice(i+1);if(value)jar.set(key,value);else jar.delete(key);}return{status:res.status,data,headers:res.headers};}
const seedMatch=sql.prepare("INSERT INTO match_history(player,room,game,ended_at,rank,score,recap) VALUES(?,'cinema',?,?,1,8,'{\"rounds\":[]}')");
seedMatch.run(owner,'guest-before-registration',now);
seedMatch.run(guest,'second-device-guest',now);
const gamesFor=async jar=>(await call(history,jar,undefined,'/api/history')).data.matches.map(match=>match.game);
assert.deepEqual(await gamesFor(jarA),['guest-before-registration']);
{
 const checkGuest=jar=>call(api,jar,undefined,'/api/account?transfer=1');
 const empty=new Map();
 assert.equal((await checkGuest(empty)).data.guestTransferScope,undefined);
 assert.equal(empty.has('sv_player'),false);
 const invitation=new Map([['sv_player',crypto.randomUUID()]]);
 const {guestTransferScope}= (await checkGuest(invitation)).data;
 assert.match(guestTransferScope,/^[a-f0-9]{64}$/);
 const transferChallenge='f'.repeat(64);
 const confirmGuest=jar=>call(api,jar,{action:'create',profile:{...profile,avatar:DEFAULT_AVATAR},guestTransferScope,transferChallenge});
 assert.equal((await confirmGuest(invitation)).status,409);
 sql.prepare('INSERT INTO profile_transfers(challenge,expires_at) VALUES (?,?)').run(transferChallenge,now-1);
 assert.equal((await confirmGuest(invitation)).status,409);
 assert.equal((await checkGuest(invitation)).data.connected,false);
 sql.prepare('UPDATE profile_transfers SET expires_at=? WHERE challenge=?').run(now+300000,transferChallenge);
 assert.equal((await confirmGuest(empty)).status,409);
 assert.equal((await confirmGuest(jarA)).status,409);
 const linked=await confirmGuest(invitation);
 assert.equal(linked.status,200);
 assert.ok(linked.data.connected&&linked.data.scope&&linked.data.hasKey);
 assert.equal(linked.data.key,undefined);
 assert.equal((await confirmGuest(invitation)).status,409);
 assert.equal((await checkGuest(invitation)).data.guestTransferScope,undefined);
 assert.equal((await privacy.DELETE(request(invitation,'DELETE',undefined,'/api/privacy'))).status,200);
 sql.prepare('DELETE FROM profile_transfers WHERE challenge=?').run(transferChallenge);
}
assert.equal((await call(api,jarA)).data.connected,false);
assert.equal((await call(api,jarA,{action:'create',profile},undefined,'https://other.local')).status,403);
jarA.delete('kk_stats');
const guestLook={id:crypto.randomUUID(),name:'Mes mailles',avatar:{...DEFAULT_AVATAR,costume:39}};
const guestOutfitScope=await playerHash('guest-outfits:'+owner);
assert.equal((await call(api,jarA,{action:'create',profile,key:legacyKey,outfits:[guestLook],guestOutfitScope:'wrong-account'})).status,409);
assert.equal((await call(api,jarA,{action:'create',profile,key:legacyKey,outfits:[{...guestLook,avatar:{...DEFAULT_AVATAR,premiumHair:34}}],guestOutfitScope})).status,409);
const created=await call(api,jarA,{action:'create',profile,key:legacyKey,outfits:[guestLook],guestOutfitScope});
assert.equal(created.data.guestOutfitsImported,true);
assert.equal(sql.prepare('SELECT name FROM favorite_outfits WHERE player=? AND id=?').get(owner,guestLook.id).name,guestLook.name);
assert.equal(created.status,200);assert.equal(created.data.key,legacyKey);assert.equal(created.data.profile.avatar.costume,39);assert.equal(created.data.connected,true);assert.ok(!JSON.stringify(created.data).includes(owner));assert.ok(!JSON.stringify(sql.prepare('SELECT * FROM player_accounts').get()).includes(legacyKey));
assert.equal((await call(api,new Map(),{action:'import',key:'KK1_'+'Z'.repeat(43)})).status,400);
sql.prepare('UPDATE player_accounts SET sealed_key=NULL WHERE player=?').run(owner);
const noKeyJar=new Map(jarA);
noKeyJar.delete('kk_account_key');noKeyJar.delete('kk_stats');
assert.equal((await call(api,noKeyJar)).data.hasKey,false);
assert.equal(sql.prepare('SELECT sealed_key FROM player_accounts WHERE player=?').get(owner).sealed_key,null);
assert.equal((await call(api,jarA)).data.hasKey,true);
assert.ok(sql.prepare('SELECT sealed_key FROM player_accounts WHERE player=?').get(owner).sealed_key);
assert.equal((await call(api,jarA,{action:'export'})).data.key,legacyKey);
const restoredSeal=sql.prepare('SELECT sealed_key FROM player_accounts WHERE player=?').get(owner).sealed_key;
assert.ok(restoredSeal && restoredSeal!==legacyKey);
const restored=await call(api,jarB,{action:'import',key:legacyKey});assert.equal(restored.status,200);
assert.ok(created.data.scope&&created.data.scope!==restored.data.scope,'A new browser session has its own display scope');
assert.deepEqual(await gamesFor(jarB),['guest-before-registration']);
assert.equal((await call(api,jarB)).data.scope,restored.data.scope);
assert.equal((await call(api,jarB,{action:'export'})).data.scope,restored.data.scope);
assert.ok(!JSON.stringify(restored.data).includes(jarB.get('sv_player')),'Account view must never expose a session cookie');assert.equal(restored.data.profile.name,'Original');assert.notEqual(jarB.get('sv_player'),owner);assert.equal(restored.data.devices,2);
assert.equal((await call(economy,jarB,undefined,'/api/economy')).data.room,140);assert.equal((await call(economy,jarB,undefined,'/api/economy')).data.daily,5);assert.ok((await call(economy,jarB,undefined,'/api/economy')).data.owned.includes(39));
assert.equal(globalThis.accountBadgeRefreshes.at(-1),owner);
const contacts=(await call(friends,jarB,undefined,'/api/friends')).data;assert.equal(contacts.me.code,'A'.repeat(16));assert.equal(contacts.friends.length,1);assert.equal(contacts.blocked.length,1);
const pulse=await call(friends,jarB,{action:'pulse',name:'Stale browser',avatar:DEFAULT_AVATAR},'/api/friends');assert.equal(sql.prepare('SELECT name FROM friend_profiles WHERE player=?').get(owner).name,'Original');assert.equal(pulse.headers.get('set-cookie'),null,'A pulse must not replace an opaque session with the account identity');
const inbox=(await call(messages,jarB,undefined,'/api/messages?code='+'C'.repeat(16))).data;assert.equal(inbox.messages[0].text,'Bonjour depuis ton ami');const overview=await call(messages,jarB,undefined,'/api/messages');assert.equal(overview.data.conversations[0].unread,1);
assert.equal((await call(statistics,jarB,undefined,'/api/player-stats')).data.allowed,false);jarB.set('kk_consent','v1-yes');const recoveredStats=await call(statistics,jarB,undefined,'/api/player-stats');assert.equal(recoveredStats.status,200);assert.equal(recoveredStats.data.totals.correct,1);
const completed=await call(daily,jarB,undefined,'/api/daily');assert.equal(completed.data.solved,true);assert.equal(completed.data.tries,1);
const joinA=await call(game,jarA,{action:'join',room:'cinema',name:'Original',avatar:profile.avatar},'/api/game');assert.equal(joinA.status,200);let state=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get('cinema').state);state.players[0].score=123;sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify(state),'cinema');
const joinB=await call(game,jarB,{action:'join',room:'cinema',name:'Obsolete',avatar:DEFAULT_AVATAR},'/api/game');assert.equal(joinB.status,200);assert.equal(joinB.data.players.length,1);assert.equal(joinB.data.players[0].score,123);assert.equal(joinB.data.players[0].name,'Original');
state=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get('cinema').state);state.phase='guess';state.round=1;state.started=Date.now();state.deadline=Date.now()+20000;sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify(state),'cinema');
await Promise.all([jarA,jarB].map(jar=>call(game,jar,{action:'answer',room:'cinema',game:state.game,round:1,answer:QUESTIONS[state.deck[0]].answer},'/api/game')));state=JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get('cinema').state);assert.ok(state.players[0].score>123&&state.players[0].score<=1123,'A single account cannot score twice by answering from two devices');
const changed={...profile,name:'Retrouvé',avatar:{...profile.avatar,premiumHair:34}};const saved=await call(api,jarB,{action:'profile',profile:changed,revision:0});assert.equal(saved.status,200);assert.equal(saved.data.profile.name,'Retrouvé');assert.equal(saved.data.profile.avatar.premiumHair,undefined,'Unowned cosmetics cannot be restored or forged');
assert.equal((await call(api,jarA,{action:'profile',profile,revision:0})).status,409);assert.equal((await call(api,jarA)).data.profile.name,'Retrouvé');
const rotated=await call(api,jarB,{action:'rotate'});assert.equal(rotated.status,200);assert.notEqual(rotated.data.key,legacyKey);assert.equal(sql.prepare('SELECT count(*) AS n FROM personal_stat_keys WHERE id=?').get(vault).n,0,'Rotation also revokes the old statistics-only credential');assert.equal((await call(api,jarA)).data.connected,false);assert.equal(await resolvePlayer(db,request(jarA)),undefined,'A revoked original UUID cannot bypass account login');assert.equal((await call(api,jarA,{action:'profile',profile,revision:1})).status,401);
assert.equal((await call(api,jarA,{action:'import',key:legacyKey})).status,400);assert.equal((await call(api,jarA,{action:'import',key:rotated.data.key})).status,200);
assert.equal((await call(privacy,jarA,{statistics:false},'/api/privacy')).status,200);assert.equal((await call(api,jarA)).data.connected,true);assert.equal((await call(api,jarA,{action:'export'})).data.key,rotated.data.key,'Optional statistics consent does not control functional account access');
sql.prepare("INSERT INTO gift_codes(id,code,label,room,daily,skins,max_uses,used,created_at) VALUES('account-gift','ACCOUNT-GIFT','Cadeau compte',1,0,'[]',1,1,?)").run(Date.now());sql.prepare("INSERT INTO gift_redemptions(id,coupon,account,room,daily,skins,created_at) VALUES('account-redeem','account-gift',?,1,0,'[]',?)").run(owner,Date.now());sql.prepare('INSERT INTO gift_attempts(account,attempts,window) VALUES(?,1,?)').run(owner,Date.now());
const exported=await call(privacy,jarA,undefined,'/api/privacy?export=1');assert.equal(exported.status,200);assert.equal(exported.data.gifts[0].label,'Cadeau compte');assert.equal(exported.data.account.profile.name,'Retrouvé');assert.ok(exported.data.favoriteOutfits.some(o=>o.id===guestLook.id&&o.avatar.costume===39));assert.ok(!JSON.stringify(exported.data).includes(rotated.data.key));assert.ok(exported.data.progression.some(e=>e.item===39));
assert.deepEqual(exported.data.matchHistory.map(match=>match.game),['guest-before-registration']);
const logout=await call(api,jarB,{action:'logout'});assert.equal(logout.status,200);assert.equal(logout.data.restoredGuest,true);assert.equal(jarB.get('sv_player'),guest);assert.equal((await call(economy,jarB,undefined,'/api/economy')).data.room,20,'Guest and account balances are never added together');
assert.equal(globalThis.accountBadgeRefreshes.at(-1),guest);
delete globalThis.accountBadgeRefreshes;
assert.deepEqual(await gamesFor(jarB),['second-device-guest']);
const deleted=await privacy.DELETE(request(jarA,'DELETE',undefined,'/api/privacy'));assert.equal(deleted.status,200);assert.equal(sql.prepare('SELECT count(*) AS n FROM player_accounts').get().n,0);assert.equal(sql.prepare('SELECT count(*) AS n FROM account_sessions').get().n,0);assert.equal(sql.prepare('SELECT count(*) AS n FROM economy_ledger WHERE player=?').get(guest).n,1);assert.equal(sql.prepare('SELECT count(*) AS n FROM friend_profiles WHERE player=?').get(peer).n,1);
assert.equal(sql.prepare('SELECT count(*) AS n FROM match_history WHERE player=?').get(owner).n,0);
assert.deepEqual(await gamesFor(jarB),['second-device-guest']);
console.log('Passed account integration: legacy key upgrade, shared profile/wallet/ownership/friends/blocks/messages/daily/stats, unique sessions, no forged cosmetics, one score across two devices, profile conflicts, key rotation/revocation, consent isolation, guest restoration, private export and deletion.');

assert.equal(sql.prepare('SELECT count(*) AS n FROM gift_redemptions WHERE account=?').get(owner).n,0);assert.equal(sql.prepare('SELECT count(*) AS n FROM gift_attempts WHERE account=?').get(owner).n,0);assert.equal(sql.prepare("SELECT used FROM gift_codes WHERE id='account-gift'").get().used,1,'Anonymous global use count survives account erasure');

const adminAccounts=await route('admin/accounts');
const adminURL='https://kikalmo.test/api/admin/accounts';
const adminToken=await (await import(authURI)).issueSession('test-only');
const adminRequest=(body,logged=true)=>new Request(adminURL,{method:body?'POST':'GET',headers:{origin:new URL(adminURL).origin,cookie:logged?'kk_admin='+adminToken:''},body:body&&JSON.stringify(body)});
assert.equal((await adminAccounts.GET(adminRequest(undefined,false))).status,401);
const oldHash=await playerHash('stats-key:'+legacyKey);
sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES(?,?,?,?,?)').run(owner,oldHash,oldHash,JSON.stringify({name:'Historique'}),now);
const listed=await (await adminAccounts.GET(adminRequest())).json();
assert.ok(listed.rows.some(r=>r.name==='Historique'&&!r.available));
assert.ok(listed.rows.some(r=>!r.version));
assert.equal((await adminAccounts.POST(adminRequest({action:'replace',version:oldHash},false))).status,403);
const recovered=await (await adminAccounts.POST(adminRequest({action:'replace',version:oldHash}))).json();
assert.ok(recovered.key.startsWith('KK1_'));
assert.equal((await adminAccounts.POST(adminRequest({action:'replace',version:oldHash}))).status,409);
assert.equal((await (await adminAccounts.POST(adminRequest({action:'reveal',version:recovered.version}))).json()).key,recovered.key);
const legacySealedRecovery=await (await import(modules.recovery)).seal(recovered.key,recovered.version,'test-only');
sql.prepare('UPDATE player_accounts SET sealed_key=? WHERE key_hash=?').run(legacySealedRecovery,recovered.version);
assert.equal((await (await adminAccounts.POST(adminRequest({action:'reveal',version:recovered.version}))).json()).key,recovered.key);
assert.match(sql.prepare('SELECT sealed_key FROM player_accounts WHERE key_hash=?').get(recovered.version).sealed_key,/^v2:/);

assert.equal((await call(api,new Map(),{action:'import',key:recovered.key})).status,200);
assert.equal((await call(api,new Map(),{action:'import',key:legacyKey})).status,400);
assert.ok(!JSON.stringify(await (await adminAccounts.GET(adminRequest())).json()).includes(recovered.key));

// Directory searches and counts cover every page, including a match beyond the first 25.
const addGuest=sql.prepare('INSERT INTO friend_profiles(player,name,code,seen,avatar) VALUES(?,?,?,?,?)');
for(let i=0;i<1000;i++){
  const suffix=String(i).padStart(4,'0');
  addGuest.run('directory-'+suffix,'Annuaire '+suffix,'DIR'+suffix,i,'{}');
}
async function directory(params){
  const request=new Request(adminURL+'?'+new URLSearchParams(params),{headers:adminRequest().headers});
  return (await adminAccounts.GET(request)).json();
}
const firstPage=await directory({q:'Annuaire',filter:'guest',limit:'25'});
assert.equal(firstPage.total,1000);
assert.equal(firstPage.rows.length,25);
const lastPage=await directory({q:'Annuaire',filter:'guest',limit:'25',offset:'975'});
assert.equal(lastPage.rows.length,25);
assert.equal(lastPage.more,false);
assert.equal(lastPage.rows.at(-1).code,'DIR0000');
assert.equal((await directory({q:'dir0000',filter:'guest'})).total,1);
assert.equal((await directory({q:'Annuaire',filter:'stored'})).total,0);
