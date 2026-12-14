import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {identityURI} from './account-modules.mjs';
import {economyURI,cosmeticsURI} from './economy-modules.mjs';
import {moduleURI,moderationURI,moderationSharedURI,reportingURI} from './moderation-modules.mjs';
const sql=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'));
let batchTail=Promise.resolve();const db={batch(statements){const task=batchTail.then(async()=>{sql.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());sql.exec('COMMIT');return results;}catch(e){sql.exec('ROLLBACK');throw e;}});batchTail=task.catch(()=>{});return task;},prepare(q){let args=[];return{bind(...v){args=v;return this;},async first(){return sql.prepare(q).get(...args)||null;},async all(){return{results:sql.prepare(q).all(...args)};},async run(){const r=sql.prepare(q).run(...args);return{meta:{changes:Number(r.changes)}};}}}};
globalThis.moderationEnv={DB:db,KIKALMO_ADMIN_SESSION_SECRET:'moderation-test-secret'};
globalThis.gameFixtures={
 bank:JSON.parse(readFileSync('lib/question-bank.json','utf8')),
 clues:JSON.parse(readFileSync('lib/question-clues.json','utf8')),
 sources:JSON.parse(readFileSync('lib/question-clue-sources.json','utf8')),
};
const gameURI=moduleURI(readFileSync('lib/game.ts','utf8').replace("import questionBank from './question-catalogue';",'const questionBank=globalThis.gameFixtures.bank;').replace("import questionClues from './question-clues.json';",'const questionClues=globalThis.gameFixtures.clues;').replace("import clueSources from './question-clue-sources.json';",'const clueSources=globalThis.gameFixtures.sources;'));
const adminURI=moduleURI(readFileSync('lib/admin-auth.ts','utf8')),analyticsURI=moduleURI(readFileSync('lib/analytics.ts','utf8').replace("'./game'",JSON.stringify(gameURI))),codesURI=moduleURI(readFileSync('lib/friends.ts','utf8').split('\n').find(s=>s.startsWith('export function friendCode')));
const imports={'../../../lib/cosmetics':cosmeticsURI,'../../../lib/request-guards':moduleURI(readFileSync('lib/request-guards.ts','utf8')),'../../../lib/match-history':moduleURI(readFileSync('lib/match-history.ts','utf8')),'../../../lib/account-identity':identityURI,'../../../lib/economy':economyURI,'../../../lib/profile':moduleURI(readFileSync('lib/profile.ts','utf8')),'../../../lib/game':gameURI,'../../../lib/analytics':analyticsURI,'../../../lib/themes':moduleURI(readFileSync('lib/themes.ts','utf8')),'../../../lib/admin-auth':adminURI,'../../../../lib/admin-auth':adminURI,'../../../lib/moderation':moderationURI,'../../../../lib/moderation':moderationURI,'../../../lib/moderation-shared':moderationSharedURI,'../../../../lib/moderation-shared':moderationSharedURI,'../../../lib/reporting':reportingURI,'../../../../lib/reporting':reportingURI,'../../../lib/friends':codesURI};
async function api(path){let source=readFileSync(path,'utf8').replace("import {env} from 'cloudflare:workers';",'const env=globalThis.moderationEnv;');for(const [key,value] of Object.entries(imports))source=source.replaceAll("'"+key+"'",JSON.stringify(value));return import(moduleURI(source));}
const game=await api('app/api/game/route.ts'),report=await api('app/api/reports/route.ts'),decisions=await api('app/api/admin/moderation/route.ts'),own=await api('app/api/moderation/route.ts'),adminReports=await api('app/api/admin/reports/route.ts'),messages=await api('app/api/messages/route.ts');
const {QUESTIONS}=await import(gameURI),admin=await import(adminURI),oldNow=Date.now;let now=oldNow();Date.now=()=>now;
const cookie='kk_admin='+await admin.issueSession(globalThis.moderationEnv.KIKALMO_ADMIN_SESSION_SECRET);
async function call(api,body,session='',origin='https://test.local'){const r=await api[body?'POST':'GET'](new Request('https://test.local/api/test',{method:body?'POST':'GET',headers:{Origin:origin,Cookie:session,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));return{status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||session};}
const play=(action,session='',extra={})=>call(game,{action,room:'cinema',...extra},session);
const decide=(body,session=cookie,origin)=>call(decisions,body,session,origin);
try{
 const a=await play('join','',{name:'Reporter'}),b=await play('join','',{name:'Target'}),other=await play('join','',{name:'Other'}),player=b.cookie.slice('sv_player='.length),reporter=a.cookie.slice('sv_player='.length);
 assert.equal(a.status,200);assert.equal(b.status,200);now+=10000;let snap=(await play('sync',a.cookie)).data;
 for(const person of [a,b,other]){const state=JSON.parse(sql.prepare("SELECT state FROM rooms WHERE id='cinema'").get().state);await play('answer',person.cookie,{game:snap.game,round:snap.round,answer:QUESTIONS[state.deck[snap.round-1]].answer});}
 const sent=await play('chat',b.cookie,{game:snap.game,round:snap.round,message:'Reported test message'});assert.equal(sent.status,200);
 const target=sent.data.messages.find(m=>m.text==='Reported test message');assert.ok(target);
 assert.equal((await call(report,{kind:'message',room:'cinema',message:target.id,reason:'abuse',detail:'Test context'},a.cookie)).status,200);
 const reportId=sql.prepare('SELECT id FROM player_reports WHERE item_key=?').get(target.id).id;assert.equal(sql.prepare('SELECT target_player FROM player_reports WHERE id=?').get(reportId).target_player,player,'Freeze the full server-side target without exposing it');
 const publicId=sql.prepare('SELECT slug FROM player_showcases WHERE player=?').get(player).slug;
 assert.equal((await call(report,{kind:'player',room:'',player:publicId,reason:'name',detail:'Test'},a.cookie)).status,200);
 const playerReportId=sql.prepare("SELECT id FROM player_reports WHERE kind='player'").get().id;
 const warning={action:'apply',reportId,kind:'warning',reason:'Respectez les autres joueurs.',requestId:crypto.randomUUID()};
 assert.equal((await decide(warning,'')).status,403);assert.equal((await decide(warning,cookie,'https://evil.local')).status,403);assert.equal((await decide({...warning,kind:'ban'})).status,400);assert.equal((await decide({...warning,reason:''})).status,400);
 assert.equal((await decide({...warning,target:reporter})).status,200);assert.equal(sql.prepare('SELECT player FROM moderation_actions WHERE id=?').get(warning.requestId).player,player,'A forged target cannot sanction the reporter');
 let state=(await call(own,null,b.cookie)).data;assert.equal(state.actions.length,1);assert.equal(state.actions[0].kind,'warning');assert.ok(!JSON.stringify(state).includes(player));assert.ok(!JSON.stringify(state).includes(reportId));
 assert.equal((await call(own,{id:warning.requestId},a.cookie)).status,404);assert.equal((await call(own,{id:warning.requestId},b.cookie)).status,200);assert.equal((await call(own,null,b.cookie)).data.actions.length,0);
 const mute={action:'apply',reportId,kind:'mute',minutes:15,reason:'Pas de propos inappropriés.',requestId:crypto.randomUUID()};
 assert.equal((await decide({...mute,minutes:-1})).status,400);const initial=await decide(mute);assert.equal(initial.status,200);const expiry=initial.data.measure.expiresAt;now+=1000;assert.equal((await decide(mute)).data.measure.expiresAt,expiry,'Retry must not extend a measure');assert.equal((await decide({...mute,reason:'Changed decision'})).status,409);
 assert.equal((await play('chat',b.cookie,{game:snap.game,round:snap.round,message:'Blocked chat'})).status,403);assert.equal((await play('emote',b.cookie,{game:snap.game,round:snap.round,message:'🔥'})).status,403);
 for(const [id,code,name] of [[player,'B'.repeat(16),'Target'],[reporter,'A'.repeat(16),'Reporter']])sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(id,code,name,'{}',now);
 sql.prepare("INSERT INTO friend_links(requester,recipient,status,created_at) VALUES(?,?,'accepted',?)").run(player,reporter,now);
 const privateSend={action:'send',code:'A'.repeat(16),text:'Private bypass',requestId:crypto.randomUUID()};assert.equal((await call(messages,privateSend,b.cookie)).status,403);assert.equal((await call(messages,null,b.cookie)).status,200,'Read access remains available');
 now+=5000;snap=(await play('sync',b.cookie)).data;assert.equal(snap.phase,'guess');const wrong='A forbidden message hidden as an answer';const guessed=await play('answer',b.cookie,{game:snap.game,round:snap.round,answer:wrong});assert.equal(guessed.status,200);assert.ok(JSON.stringify(guessed.data).includes(wrong));assert.ok(!JSON.stringify((await play('sync',a.cookie)).data).includes(wrong),'Muted guesses must never broadcast arbitrary text');
 const current=JSON.parse(sql.prepare("SELECT state FROM rooms WHERE id='cinema'").get().state),correct=await play('answer',b.cookie,{game:snap.game,round:snap.round,answer:QUESTIONS[current.deck[snap.round-1]].answer});assert.equal(correct.data.result,'correct','A muted player can still score');
 await play('profile',b.cookie,{name:'Renamed'});assert.equal((await play('chat',b.cookie,{game:snap.game,round:snap.round,message:'Rename bypass'})).status,403);
 const device=crypto.randomUUID();sql.prepare('INSERT INTO player_accounts(player,key_hash,vault,profile,created_at) VALUES(?,?,?,?,?)').run(player,'key-hash','vault',JSON.stringify({name:'Renamed',avatar:{}}),now);sql.prepare('INSERT INTO account_sessions(token,player,created_at,expires_at) VALUES(?,?,?,?)').run(device,player,now,now+86400000);const second='sv_player='+device;assert.equal((await play('chat',second,{game:snap.game,round:snap.round,message:'Second device bypass'})).status,403);
 now=expiry+1;assert.equal((await call(own,null,second)).data.mutedUntil,null,'Expiry lifts mute automatically');assert.equal((await play('join',second,{name:'Renamed'})).status,200);
 const suspension={...mute,kind:'suspend',minutes:60,reason:'Suspension après examen du contexte.',requestId:crypto.randomUUID()};assert.equal((await decide(suspension)).status,200);
 for(const action of ['join','sync','answer','chat','emote'])assert.equal((await play(action,second,{room:'animals',name:'New name',answer:'x',message:'x'})).status,403,action);
 assert.equal((await play('leave',second)).status,200);assert.equal((await play('join',a.cookie,{name:'Reporter',room:'animals'})).status,200,'No collateral suspension');
 assert.equal((await decide({action:'revoke',id:suspension.requestId,reason:'Erreur corrigée après réexamen.'})).status,200);assert.equal((await play('join',second,{name:'Renamed',room:'animals'})).status,200,'Revocation restores access immediately');
 const history=(await call(adminReports,null,cookie)).data.reports.find(r=>r.id===reportId);assert.equal(history.moderation.available,true);assert.ok(history.moderation.actions.some(m=>m.id===warning.requestId&&m.acknowledgedAt));assert.ok(history.moderation.actions.some(m=>m.id===suspension.requestId&&m.revokedAt));assert.ok(!JSON.stringify(history).includes(player));assert.ok(!JSON.stringify(history).includes(device));assert.equal(sql.prepare('SELECT count(*) n FROM moderation_actions WHERE id=?').get(mute.requestId).n,1);
 // Legacy prefixes are resolved conservatively. Frozen targets survive later collisions.
 const legacy='e'.repeat(64);sql.prepare("INSERT INTO player_reports(id,reporter,kind,room,item_key,reason,detail,context,created_at,status) VALUES(?,?,'message','cinema','legacy','spam','',?,?,'open')").run(legacy,reporter,JSON.stringify({player:player.slice(0,8),name:'Target',text:'Old target',at:now}),now);
 const old={...warning,reportId:legacy,requestId:crypto.randomUUID()};assert.equal((await decide(old)).status,200);const collision=player.slice(0,8)+'-'+crypto.randomUUID().slice(9);sql.prepare('INSERT INTO friend_profiles(player,code,name,avatar,seen) VALUES(?,?,?,?,?)').run(collision,'C'.repeat(16),'Same prefix','{}',now);assert.equal((await decide({...old,requestId:crypto.randomUUID()})).status,409,'Ambiguous old identity must never be sanctioned');assert.equal((await decide({...warning,requestId:crypto.randomUUID()})).status,200,'Frozen new identity remains authoritative');
 const question='d'.repeat(64);sql.prepare("INSERT INTO player_reports(id,reporter,kind,room,item_key,reason,detail,context,created_at,status) VALUES(?,?,'question','cinema','1','error','','{}',?,'open')").run(question,reporter,now);assert.equal((await decide({...warning,reportId:question,requestId:crypto.randomUUID()})).status,400);
 // Only a server-frozen UUID authorizes a decision on a player report, even after a rename and prefix collision.
 const profileWarning={...warning,reportId:playerReportId,requestId:crypto.randomUUID(),target:reporter};
 assert.equal((await decide(profileWarning)).status,200);
 assert.equal(sql.prepare('SELECT player FROM moderation_actions WHERE id=?').get(profileWarning.requestId).player,player);
 sql.prepare('UPDATE player_reports SET target_player=NULL WHERE id=?').run(playerReportId);
 assert.equal((await decide({...profileWarning,requestId:crypto.randomUUID()})).status,409);
 console.log('Passed moderation: authenticated decisions, fixed target, warning delivery/reading, no identity leaks, retry idempotence, chat/emote/private-message enforcement, hidden-guess bypass protection, scoring preserved, rename and account-device continuity, expiry, suspension across rooms, revocation, history and safe legacy resolution.');
}finally{Date.now=oldNow;delete globalThis.moderationEnv;sql.close();}
